import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";

type Part = { id: string; name: string; qty: number; unit_cost_lkr: number | null; sell_price_lkr: number };
async function guard() {
  const acc = await getAccess();
  if (!acc || (acc.role !== "admin" && !acc.perms.includes("fleet"))) return { err: NextResponse.json({ error: "No fleet / garage access" }, { status: 403 }) };
  const { DB } = await cfEnv(); if (!DB) return { err: NextResponse.json({ error: "Database not bound" }, { status: 503 }) };
  return { acc, DB };
}

export async function GET(req: Request) {
  const g = await guard(); if (g.err) return g.err;
  const DB = g.DB!;
  const u = new URL(req.url);
  const [jobs, parts, plates] = await Promise.all([
    DB.prepare("SELECT * FROM job_cards ORDER BY job_date DESC, created_at DESC LIMIT 500").all(),
    DB.prepare("SELECT id,name,sku,qty,unit_cost_lkr,sell_price_lkr FROM spare_parts ORDER BY name").all(),
    DB.prepare("SELECT plate_no FROM bike_units ORDER BY plate_no").all<{ plate_no: string }>(),
  ]);
  const out: Record<string, unknown> = { jobs: jobs.results, parts: parts.results, plates: plates.results.map((p) => p.plate_no) };
  if (u.searchParams.get("report")) {
    if (g.acc!.role !== "admin") return NextResponse.json({ ...out, report: null });
    const from = u.searchParams.get("from") || "0000-00-00", to = u.searchParams.get("to") || "9999-12-31";
    const q = (sql: string) => DB.prepare(sql).bind(from, to).all().then((r) => r.results);
    const [totals, byBike, byMonth] = await Promise.all([
      q("SELECT COALESCE(SUM(parts_cost_lkr),0) parts, COALESCE(SUM(labour_lkr),0) labour, COUNT(*) jobs FROM job_cards WHERE job_date BETWEEN ? AND ?"),
      q("SELECT UPPER(bike) bike, COUNT(*) jobs, COALESCE(SUM(parts_cost_lkr),0) parts, COALESCE(SUM(labour_lkr),0) labour FROM job_cards WHERE job_date BETWEEN ? AND ? GROUP BY UPPER(bike) ORDER BY parts+labour DESC"),
      q("SELECT substr(job_date,1,7) month, COUNT(*) jobs, COALESCE(SUM(parts_cost_lkr),0) parts, COALESCE(SUM(labour_lkr),0) labour FROM job_cards WHERE job_date BETWEEN ? AND ? GROUP BY month ORDER BY month DESC"),
    ]);
    out.report = { totals: totals[0], byBike, byMonth };
  }
  return NextResponse.json(out);
}

// Create a garage job: parts are priced per line, deducted from stock; labour is kept separately.
export async function POST(req: Request) {
  const g = await guard(); if (g.err) return g.err;
  const DB = g.DB!;
  const b = (await req.json()) as { bike?: string; job_date?: string; work?: string; garage?: string; odometer?: string; labour?: string; items?: { part_id: string; qty: number; price: number }[] };
  const bike = String(b.bike || "").toUpperCase().trim();
  if (!bike || !b.job_date || !b.work) return NextResponse.json({ error: "Bike registration number, date and description are required" }, { status: 400 });
  const items = (b.items || []).filter((i) => i.part_id && Number(i.qty) > 0);
  const parts = (await DB.prepare("SELECT id,name,qty,unit_cost_lkr,sell_price_lkr FROM spare_parts").all<Part>()).results;
  const lines = [];
  for (const i of items) {
    const p = parts.find((x) => x.id === i.part_id); if (!p) return NextResponse.json({ error: "Unknown spare part" }, { status: 400 });
    const qty = Math.round(Number(i.qty)); if (qty > p.qty) return NextResponse.json({ error: `Only ${p.qty} × ${p.name} in stock` }, { status: 400 });
    const price = Math.max(0, Math.round(Number(i.price ?? p.unit_cost_lkr ?? 0)));
    lines.push({ part_id: p.id, name: p.name, qty, price, total: qty * price });
  }
  const partsCost = lines.reduce((a, l) => a + l.total, 0), labour = Math.max(0, Math.round(Number(b.labour) || 0));
  const id = uid();
  const st = [DB.prepare(`INSERT INTO job_cards (id,job_date,bike,odometer,work,parts_cost_lkr,labour_lkr,garage,status,parts_used,created_by) VALUES (?,?,?,?,?,?,?,?,'done',?,?)`)
    .bind(id, b.job_date, bike, b.odometer ? Math.round(Number(b.odometer)) : null, String(b.work).slice(0, 1000), partsCost, labour, b.garage || null, JSON.stringify(lines), g.acc!.user),
    ...lines.map((l) => DB.prepare("UPDATE spare_parts SET qty=qty-? WHERE id=? AND qty>=?").bind(l.qty, l.part_id, l.qty)),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'garage_job','job_cards',?,?)").bind(g.acc!.user, id, JSON.stringify({ bike, partsCost, labour, lines }).slice(0, 2000))];
  await DB.batch(st);
  return NextResponse.json({ ok: true, id, partsCost, labour, total: partsCost + labour });
}
