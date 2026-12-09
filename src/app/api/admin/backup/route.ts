import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
const TABLES = ["bike_models", "bike_units", "customers", "bookings", "payments", "expenses", "job_cards", "spare_parts", "part_sales", "staff", "settings", "sms_templates", "sms_logs", "audit_logs"];

async function dump(DB: NonNullable<Awaited<ReturnType<typeof cfEnv>>["DB"]>) {
  const data: Record<string, unknown[]> = {};
  for (const t of TABLES) data[t] = (await DB.prepare(`SELECT * FROM ${t}`).all()).results;
  return { app: "sri-lanka-bike-rentals", version: 1, created_at: new Date().toISOString(), data };
}
// GET: list backups | ?download=key | ?now=1 (download a fresh backup)
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB, PRIVATE_STORAGE } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const u = new URL(req.url); const key = u.searchParams.get("download");
  if (u.searchParams.get("now") || key) {
    const body = key ? await (await PRIVATE_STORAGE?.get(key))?.body : JSON.stringify(await dump(DB));
    if (!body) return NextResponse.json({ error: "Backup not found" }, { status: 404 });
    return new Response(body as BodyInit, { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="slbr-backup-${new Date().toISOString().slice(0, 10)}.json"` } });
  }
  const list = PRIVATE_STORAGE ? await (PRIVATE_STORAGE as unknown as { list(o: object): Promise<{ objects: { key: string; size: number; uploaded: string }[] }> }).list({ prefix: "backups/" }) : { objects: [] };
  return NextResponse.json({ backups: list.objects.map((o) => ({ key: o.key, size: o.size, uploaded: o.uploaded })).reverse() });
}
// POST {action:"create"} → save to R2 | {action:"restore", key} or {action:"restore", backup:{...}} → restore (rows replaced by id; nothing else deleted)
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB, PRIVATE_STORAGE } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as { action: string; key?: string; backup?: { app?: string; data?: Record<string, Record<string, unknown>[]> }; mode?: string };
  if (b.action === "create") {
    if (!PRIVATE_STORAGE) return NextResponse.json({ error: "Storage not bound" }, { status: 503 });
    const key = `backups/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    await PRIVATE_STORAGE.put(key, JSON.stringify(await dump(DB)), { httpMetadata: { contentType: "application/json" } });
    return NextResponse.json({ ok: true, key });
  }
  if (b.action === "restore") {
    let bk = b.backup;
    if (b.key) { const o = await PRIVATE_STORAGE?.get(b.key); if (!o) return NextResponse.json({ error: "Backup not found" }, { status: 404 }); bk = JSON.parse(await new Response(o.body).text()); }
    if (bk?.app !== "sri-lanka-bike-rentals" || !bk.data) return NextResponse.json({ error: "Not a valid backup file" }, { status: 400 });
    // safety copy first
    if (PRIVATE_STORAGE) await PRIVATE_STORAGE.put(`backups/${new Date().toISOString().replace(/[:.]/g, "-")}-before-restore.json`, JSON.stringify(await dump(DB)));
    let rows = 0;
    for (const t of TABLES) {
      const list = bk.data[t] || []; if (!list.length) continue;
      const cols = (await DB.prepare(`SELECT name FROM pragma_table_info('${t}')`).all<{ name: string }>()).results.map((c) => c.name);
      const stmts = list.map((r) => { const k = Object.keys(r).filter((c) => cols.includes(c)); return DB.prepare(`INSERT OR REPLACE INTO ${t} (${k.join(",")}) VALUES (${k.map(() => "?").join(",")})`).bind(...k.map((c) => r[c] as unknown)); });
      for (let i = 0; i < stmts.length; i += 50) await DB.batch(stmts.slice(i, i + 50));
      rows += list.length;
    }
    await DB.prepare("INSERT INTO audit_logs (actor,action,entity,detail) VALUES ('admin','restore_backup','all',?)").bind(`${rows} rows`).run();
    return NextResponse.json({ ok: true, rows });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
