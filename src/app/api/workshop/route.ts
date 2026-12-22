import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv, uid, type D1Database } from "@/lib/cf";
import { normPlate } from "@/lib/rental";

// Internal workshop: spare parts are bought for our own bikes (never sold). Parts used on a repair job are
// deducted from stock at cost; garage / labour fee is kept separately; monthly cost per vehicle.
type Line = { line: string; part_id: string; name: string; qty: number; unit_cost: number; total: number; at: string; by: string };
type Job = { id: string; job_date: string; bike: string; odometer: number | null; work: string | null; garage: string | null; parts_cost_lkr: number; labour_lkr: number; status: string; parts_used: string | null; created_by: string | null; completed_at: string | null; created_at: string };
const lines = (j: { parts_used: string | null }) => { try { const v = JSON.parse(j.parts_used || "[]"); return Array.isArray(v) ? (v as Line[]) : []; } catch { return []; } };
const int = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
const slToday = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);

let ready = false; // add new columns once per worker instance (safe to repeat)
async function ensure(DB: D1Database) {
  if (ready) return;
  await DB.prepare("ALTER TABLE spare_parts ADD COLUMN keywords TEXT").run().catch(() => null);
  await DB.prepare("ALTER TABLE job_cards ADD COLUMN completed_at TEXT").run().catch(() => null);
  await DB.prepare("ALTER TABLE job_cards ADD COLUMN parts_used TEXT").run().catch(() => null);
  await DB.prepare("ALTER TABLE job_cards ADD COLUMN created_by TEXT").run().catch(() => null);
  ready = true;
}
async function guard() {
  const acc = await getAccess();
  if (!acc || (acc.role !== "admin" && !acc.perms.includes("pos") && !acc.perms.includes("fleet"))) return { err: NextResponse.json({ error: "No workshop access" }, { status: 403 }) };
  const { DB } = await cfEnv(); if (!DB) return { err: NextResponse.json({ error: "Database not bound" }, { status: 503 }) };
  await ensure(DB);
  return { acc, DB };
}
const audit = (DB: D1Database, actor: string, action: string, id: string, detail: unknown) =>
  DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'workshop',?,?)").bind(actor, action, id, JSON.stringify(detail).slice(0, 2000));

export async function GET(req: Request) {
  const g = await guard(); if (g.err) return g.err; const DB = g.DB!;
  const u = new URL(req.url); const view = u.searchParams.get("view") || "jobs";
  if (view === "parts") return NextResponse.json({ parts: (await DB.prepare("SELECT id, name, keywords, unit_cost_lkr, qty, reorder_level FROM spare_parts ORDER BY name").all()).results });
  if (view === "plates") {
    const { results } = await DB.prepare(`SELECT plate_no AS p FROM bike_units UNION SELECT DISTINCT unit_plate FROM bookings WHERE unit_plate IS NOT NULL AND unit_plate <> '' UNION SELECT DISTINCT bike FROM job_cards WHERE bike IS NOT NULL AND bike <> ''`).all<{ p: string }>();
    const fleet = new Set((await DB.prepare("SELECT plate_no FROM bike_units").all<{ plate_no: string }>()).results.map((r) => normPlate(r.plate_no)));
    const all = [...new Set(results.map((r) => normPlate(r.p)).filter(Boolean))].sort();
    return NextResponse.json({ plates: all.map((p) => ({ plate: p, inFleet: fleet.has(p) })) });
  }
  if (view === "report") {
    const month = /^\d{4}-\d{2}$/.test(u.searchParams.get("month") || "") ? u.searchParams.get("month")! : slToday().slice(0, 7);
    const jobs = (await DB.prepare("SELECT * FROM job_cards WHERE substr(job_date,1,7)=? ORDER BY bike, job_date").bind(month).all<Job>()).results;
    const by = new Map<string, { plate: string; jobs: number; open: number; partsCost: number; labour: number; parts: Map<string, { name: string; qty: number; cost: number }> }>();
    for (const j of jobs) {
      const plate = normPlate(j.bike || "—");
      const v = by.get(plate) || { plate, jobs: 0, open: 0, partsCost: 0, labour: 0, parts: new Map() };
      v.jobs++; if (j.status !== "done") v.open++;
      v.labour += j.labour_lkr || 0;
      const ls = lines(j);
      // jobs entered before line-by-line tracking only have a total
      if (ls.length) for (const l of ls) { const p = v.parts.get(l.part_id || l.name) || { name: l.name, qty: 0, cost: 0 }; p.qty += l.qty; p.cost += l.total; v.parts.set(l.part_id || l.name, p); v.partsCost += l.total; }
      else if (j.parts_cost_lkr) { const p = v.parts.get("_legacy") || { name: "Parts (total only)", qty: 0, cost: 0 }; p.cost += j.parts_cost_lkr; v.parts.set("_legacy", p); v.partsCost += j.parts_cost_lkr; }
      by.set(plate, v);
    }
    const vehicles = [...by.values()].map((v) => ({ ...v, parts: [...v.parts.values()].sort((a, b) => b.cost - a.cost), total: v.partsCost + v.labour })).sort((a, b) => b.total - a.total);
    const totals = vehicles.reduce((a, v) => ({ parts: a.parts + v.partsCost, labour: a.labour + v.labour, total: a.total + v.total, jobs: a.jobs + v.jobs }), { parts: 0, labour: 0, total: 0, jobs: 0 });
    return NextResponse.json({ month, vehicles, totals });
  }
  const status = u.searchParams.get("status") || "open";
  const where = status === "all" ? "1=1" : status === "done" ? "status='done'" : "COALESCE(status,'open')<>'done'";
  const jobs = (await DB.prepare(`SELECT * FROM job_cards WHERE ${where} ORDER BY ${status === "done" ? "COALESCE(completed_at, created_at) DESC" : "created_at DESC"} LIMIT 300`).all<Job>()).results;
  return NextResponse.json({ jobs: jobs.map((j) => ({ ...j, lines: lines(j) })) });
}

export async function POST(req: Request) {
  const g = await guard(); if (g.err) return g.err; const DB = g.DB!; const user = g.acc!.user; const admin = g.acc!.role === "admin";
  const b = (await req.json()) as Record<string, string>;
  const err = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });

  // ---- Spare parts inventory (stock-in at cost; no selling)
  if (b.action === "part_create") {
    const name = String(b.name || "").trim(); if (name.length < 2) return err("Enter the part name");
    const cost = int(b.unit_cost), qty = int(b.qty);
    const dup = (await DB.prepare("SELECT id FROM spare_parts WHERE LOWER(name)=LOWER(?) LIMIT 1").bind(name).all()).results[0];
    if (dup) return err("A part with this name already exists — use Stock in on that part");
    const id = uid();
    await DB.batch([DB.prepare("INSERT INTO spare_parts (id, sku, name, keywords, unit_cost_lkr, qty, reorder_level) VALUES (?,?,?,?,?,?,2)").bind(id, `P-${id.slice(0, 6).toUpperCase()}`, name, String(b.keywords || "").trim() || null, cost, qty),
      audit(DB, user, "part_create", id, { name, cost, qty })]);
    return NextResponse.json({ ok: true, id });
  }
  if (b.action === "part_update") {
    const name = String(b.name || "").trim(); if (name.length < 2) return err("Enter the part name");
    await DB.batch([DB.prepare("UPDATE spare_parts SET name=?, keywords=?, unit_cost_lkr=? WHERE id=?").bind(name, String(b.keywords || "").trim() || null, int(b.unit_cost), b.id),
      audit(DB, user, "part_update", b.id, { name, keywords: b.keywords, cost: int(b.unit_cost) })]);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "stock_in") {
    const qty = int(b.qty); if (!qty) return err("Enter the quantity bought");
    const st = [DB.prepare(`UPDATE spare_parts SET qty=qty+?${b.unit_cost !== undefined && b.unit_cost !== "" ? ", unit_cost_lkr=?" : ""} WHERE id=?`).bind(...(b.unit_cost !== undefined && b.unit_cost !== "" ? [qty, int(b.unit_cost), b.id] : [qty, b.id])),
      audit(DB, user, "stock_in", b.id, { qty, unit_cost: b.unit_cost })];
    await DB.batch(st); return NextResponse.json({ ok: true });
  }

  // ---- Repair jobs (open → add parts / fee as work progresses → completed)
  if (b.action === "job_create") {
    const plate = normPlate(b.plate || ""); if (plate.length < 3) return err("Enter the vehicle registration number (e.g. BFU 6238)");
    const date = /^\d{4}-\d{2}-\d{2}$/.test(b.job_date || "") ? b.job_date : slToday();
    const id = uid();
    const st = [DB.prepare("INSERT INTO job_cards (id, job_date, bike, odometer, work, garage, labour_lkr, parts_cost_lkr, status, parts_used, created_by) VALUES (?,?,?,?,?,?,?,0,'open','[]',?)")
      .bind(id, date, plate, b.odometer ? int(b.odometer) : null, String(b.work || "").slice(0, 500) || null, String(b.garage || "").slice(0, 120) || null, int(b.labour), user),
      audit(DB, user, "job_create", id, { plate, date })];
    if (b.add_to_fleet === "1") st.push(DB.prepare("INSERT OR IGNORE INTO bike_units (id, plate_no, status) VALUES (?,?,'available')").bind(uid(), plate));
    await DB.batch(st); return NextResponse.json({ ok: true, id });
  }
  const job = b.job_id ? (await DB.prepare("SELECT * FROM job_cards WHERE id=?").bind(b.job_id).all<Job>()).results[0] : null;
  if (!job) return err("Repair job not found", 404);
  const open = job.status !== "done";
  if (b.action === "job_reopen") { if (!admin) return err("Only the Admin can reopen a completed job", 403);
    await DB.batch([DB.prepare("UPDATE job_cards SET status='open', completed_at=NULL WHERE id=?").bind(job.id), audit(DB, user, "job_reopen", job.id, {})]); return NextResponse.json({ ok: true }); }
  if (!open) return err("This job is completed — ask the Admin to reopen it to make changes", 403);

  if (b.action === "job_update") {
    const upd = { work: String(b.work ?? job.work ?? "").slice(0, 500) || null, garage: String(b.garage ?? job.garage ?? "").slice(0, 120) || null,
      odometer: b.odometer !== undefined ? (b.odometer === "" ? null : int(b.odometer)) : job.odometer, labour_lkr: b.labour !== undefined ? int(b.labour) : job.labour_lkr,
      job_date: /^\d{4}-\d{2}-\d{2}$/.test(b.job_date || "") ? b.job_date : job.job_date };
    await DB.batch([DB.prepare("UPDATE job_cards SET work=?, garage=?, odometer=?, labour_lkr=?, job_date=? WHERE id=?").bind(upd.work, upd.garage, upd.odometer, upd.labour_lkr, upd.job_date, job.id),
      audit(DB, user, "job_update", job.id, upd)]);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "job_add_part") {
    const qty = int(b.qty); if (!qty) return err("Enter the quantity used");
    const part = (await DB.prepare("SELECT id, name, unit_cost_lkr, qty FROM spare_parts WHERE id=?").bind(b.part_id).all<{ id: string; name: string; unit_cost_lkr: number; qty: number }>()).results[0];
    if (!part) return err("Part not found");
    if (part.qty < qty) return err(`Only ${part.qty} × ${part.name} in stock`);
    // deduct stock only if enough is still there (another job may have just used it)
    const res = await DB.prepare("UPDATE spare_parts SET qty=qty-? WHERE id=? AND qty>=?").bind(qty, part.id, qty).run();
    if (!res.meta?.changes) return err(`Not enough ${part.name} in stock`);
    const line: Line = { line: uid().slice(0, 8), part_id: part.id, name: part.name, qty, unit_cost: part.unit_cost_lkr || 0, total: qty * (part.unit_cost_lkr || 0), at: new Date().toISOString(), by: user };
    for (let attempt = 0; attempt < 3; attempt++) {
      const cur = (await DB.prepare("SELECT parts_used FROM job_cards WHERE id=?").bind(job.id).all<{ parts_used: string | null }>()).results[0];
      const ls = [...lines({ parts_used: cur?.parts_used ?? null }), line];
      const r = await DB.prepare("UPDATE job_cards SET parts_used=?, parts_cost_lkr=? WHERE id=? AND COALESCE(parts_used,'')=COALESCE(?, '')").bind(JSON.stringify(ls), ls.reduce((a, l) => a + l.total, 0), job.id, cur?.parts_used ?? null).run();
      if (r.meta?.changes) { await audit(DB, user, "job_add_part", job.id, line).run(); return NextResponse.json({ ok: true, line }); }
    }
    await DB.prepare("UPDATE spare_parts SET qty=qty+? WHERE id=?").bind(qty, part.id).run(); // give stock back if the job could not be saved
    return err("The job was busy — please try again", 409);
  }
  if (b.action === "job_remove_part") {
    const ls = lines(job); const l = ls.find((x) => x.line === b.line); if (!l) return err("Line not found");
    const rest = ls.filter((x) => x.line !== b.line);
    const r = await DB.prepare("UPDATE job_cards SET parts_used=?, parts_cost_lkr=? WHERE id=? AND COALESCE(parts_used,'')=COALESCE(?, '')").bind(JSON.stringify(rest), rest.reduce((a, x) => a + x.total, 0), job.id, job.parts_used).run();
    if (!r.meta?.changes) return err("The job changed — refresh and try again", 409);
    await DB.batch([DB.prepare("UPDATE spare_parts SET qty=qty+? WHERE id=?").bind(l.qty, l.part_id), audit(DB, user, "job_remove_part", job.id, l)]);
    return NextResponse.json({ ok: true });
  }
  if (b.action === "job_complete") {
    await DB.batch([DB.prepare("UPDATE job_cards SET status='done', completed_at=CURRENT_TIMESTAMP, labour_lkr=? WHERE id=?").bind(b.labour !== undefined ? int(b.labour) : job.labour_lkr, job.id),
      audit(DB, user, "job_complete", job.id, { labour: b.labour })]);
    return NextResponse.json({ ok: true });
  }
  return err("Unknown action");
}
