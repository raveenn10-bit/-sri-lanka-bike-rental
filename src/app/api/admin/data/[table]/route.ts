import { ensureRateColumns } from "@/lib/rates";
import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { TABLES } from "@/lib/admin/modules";
import { cfEnv, uid } from "@/lib/cf";
import { normPlate } from "@/lib/rental";

type DBx = NonNullable<Awaited<ReturnType<typeof cfEnv>>["DB"]>;
type Pay = { booking_id?: unknown; amount_lkr?: unknown; kind?: unknown; status?: unknown } | null | undefined;
// What a payment adds to its booking's "paid" amount (same rule as Finance). Editing or deleting a payment must move the bill too.
const counts = (p: Pay) => (p && p.booking_id && p.status === "confirmed" && p.kind !== "deposit" ? (p.kind === "refund" ? -1 : 1) * (Number(p.amount_lkr) || 0) : 0);
const move = (DB: DBx, bookingId: unknown, v: number) => DB.prepare("UPDATE bookings SET paid_lkr=MAX(0,COALESCE(paid_lkr,0)+?), updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(v, String(bookingId));
// A model can never have fewer bikes than its known number plates (in the fleet list or out on rent).
async function raiseTotal(DB: DBx, modelId: string) {
  const [u, b, m] = await Promise.all([
    DB.prepare("SELECT plate_no p FROM bike_units WHERE model_id=? AND COALESCE(status,'') <> 'blocked'").bind(modelId).all<{ p: string }>(),
    DB.prepare("SELECT unit_plate p FROM bookings WHERE model_id=? AND status='active' AND COALESCE(unit_plate,'') <> ''").bind(modelId).all<{ p: string }>(),
    DB.prepare("SELECT available_quantity q FROM bike_models WHERE id=?").bind(modelId).all<{ q: number }>()]);
  const known = new Set([...u.results, ...b.results].map((x) => normPlate(x.p))).size, q = Number(m.results[0]?.q) || 0;
  if (known > q) await DB.prepare("UPDATE bike_models SET available_quantity=? WHERE id=?").bind(known, modelId).run();
  return Math.max(known, q);
}

async function ctx(params: Promise<{ table: string }>, write: boolean) {
  const cfg = TABLES[(await params).table];
  const acc = await getAccess(); const role = acc?.role;
  if (!cfg) return { err: NextResponse.json({ error: "Unknown module" }, { status: 404 }) };
  if (acc && role !== "admin" && !acc.perms.includes(cfg.section)) return { err: NextResponse.json({ error: "No access to this section" }, { status: 403 }) };
  if (!role || (cfg.adminOnly && write && role !== "admin")) return { err: NextResponse.json({ error: "Forbidden — admin only" }, { status: 403 }) };
  if (write && cfg.readOnly) return { err: NextResponse.json({ error: "Read only" }, { status: 403 }) };
  const { DB } = await cfEnv();
  if (!DB) return { err: NextResponse.json({ error: "Database not bound" }, { status: 503 }) };
  return { cfg, DB, role };
}
export async function GET(_: Request, { params }: { params: Promise<{ table: string }> }) {
  const c = await ctx(params, false); if (c.err) return c.err;
  const { results } = await c.DB!.prepare(`SELECT * FROM ${c.cfg!.table} ORDER BY ${c.cfg!.order} LIMIT 500`).all();
  return NextResponse.json({ rows: results, role: c.role });
}
export async function POST(req: Request, { params }: { params: Promise<{ table: string }> }) {
  const c = await ctx(params, true); if (c.err) return c.err;
  const body = (await req.json()) as Record<string, unknown>;
  if (c.cfg!.table === "bike_units" && body.plate_no) body.plate_no = normPlate(String(body.plate_no));
  if (c.cfg!.table === "bike_units" && !body.id && !body.plate_no) return NextResponse.json({ error: "Enter the number plate" }, { status: 400 });
  const isPay = c.cfg!.table === "payments"; let before: Pay = null;
  if (isPay) {
    if (body.booking_id) { // accept the booking number (BK-…) as well as the internal id
      const b = (await c.DB!.prepare("SELECT id FROM bookings WHERE id=?1 OR booking_number=UPPER(?1)").bind(String(body.booking_id).trim()).all<{ id: string }>()).results[0];
      if (!b) return NextResponse.json({ error: "No booking found with this reference (use the BK-… number)" }, { status: 400 });
      body.booking_id = b.id;
    }
    if (body.id) { before = (await c.DB!.prepare("SELECT * FROM payments WHERE id=?").bind(String(body.id)).all<NonNullable<Pay>>()).results[0]; if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 }); }
  }
  if (c.cfg!.table === "bike_models" && !body.id) {
    if (!body.name || !body.daily_rate_lkr) return NextResponse.json({ error: "Name and daily rate are required" }, { status: 400 });
    const slug = String(body.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    await c.DB!.prepare("INSERT INTO bike_models (id,slug,name,daily_rate_lkr,weekly_rate_lkr,monthly_rate_lkr,deposit_lkr,image_url) VALUES (?,?,?,0,0,0,0,'/images/bikes/honda-dio-bs4.webp')").bind(slug, slug, String(body.name)).run().catch(() => null);
    body.id = slug;
  }
  if (c.cfg!.table === "bike_models") {
    await ensureRateColumns(c.DB!);
    // "In the shop now" is easier to count than every bike owned: total = in the shop + out on rent
    if (body.in_shop !== undefined && body.in_shop !== "") {
      const n = Number(body.in_shop); if (!Number.isInteger(n) || n < 0) return NextResponse.json({ error: "Enter how many bikes are in the shop" }, { status: 400 });
      const out = (await c.DB!.prepare("SELECT COUNT(*) n FROM bookings WHERE model_id=? AND status='active'").bind(String(body.id)).all<{ n: number }>()).results[0]?.n ?? 0;
      body.available_quantity = n + out;
    }
  }
  const cols = c.cfg!.cols.map((x) => x.key).filter((k) => k in body);
  const vals = cols.map((k) => {
    const t = c.cfg!.cols.find((x) => x.key === k)!.type; const v = body[k];
    if (t === "number") { if (v === "" || v == null) return null; const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new Error(`${k} must be ≥ 0`); return Math.round(n); }
    if (t === "bool") return v ? 1 : 0;
    if (v === "" && (t === "model" || k === "booking_id")) return null;
    return v == null ? null : String(v).slice(0, 1000);
  });
  let total: number | undefined;
  try {
    if (body.id) await c.DB!.prepare(`UPDATE ${c.cfg!.table} SET ${cols.map((k) => `${k}=?`).join(",")} WHERE id=?`).bind(...vals, String(body.id)).run();
    else await c.DB!.prepare(`INSERT INTO ${c.cfg!.table} (id,${cols.join(",")}) VALUES (?,${cols.map(() => "?").join(",")})`).bind(uid(), ...vals).run();
    await c.DB!.prepare(`INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,?,?,?)`).bind(c.role, body.id ? "update" : "create", c.cfg!.table, String(body.id ?? ""), JSON.stringify(body).slice(0, 800)).run();
    if (isPay) {
      const after: Pay = { ...(before || { status: "pending_verification" }), ...Object.fromEntries(cols.map((k, i) => [k, vals[i]])) };
      const st = [...(counts(before) ? [move(c.DB!, before!.booking_id, -counts(before))] : []), ...(counts(after) ? [move(c.DB!, after.booking_id, counts(after))] : [])];
      if (st.length) await c.DB!.batch(st);
    }
    if (c.cfg!.table === "bike_units" && body.model_id) total = await raiseTotal(c.DB!, String(body.model_id));
  } catch (e) { return NextResponse.json({ error: (e as Error).message.includes("UNIQUE") ? "Duplicate record" : (e as Error).message }, { status: 400 }); }
  return NextResponse.json({ ok: true, total });
}
export async function DELETE(req: Request, { params }: { params: Promise<{ table: string }> }) {
  const c = await ctx(params, true); if (c.err) return c.err;
  if (c.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  if (c.cfg!.table === "bike_models") return NextResponse.json({ error: "Deactivate models instead of deleting" }, { status: 400 });
  const id = new URL(req.url).searchParams.get("id");
  const row = (await c.DB!.prepare(`SELECT * FROM ${c.cfg!.table} WHERE id=?`).bind(id).all<Record<string, unknown>>()).results[0];
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const paid = c.cfg!.table === "payments" ? counts(row as Pay) : 0;
  await c.DB!.batch([c.DB!.prepare(`DELETE FROM ${c.cfg!.table} WHERE id=?`).bind(id), ...(paid ? [move(c.DB!, row.booking_id, -paid)] : []),
    c.DB!.prepare(`INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES ('admin','delete',?,?,?)`).bind(c.cfg!.table, id, JSON.stringify(row).slice(0, 2000))]);
  return NextResponse.json({ ok: true });
}
