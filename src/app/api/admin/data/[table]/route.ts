import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { TABLES } from "@/lib/admin/modules";
import { cfEnv, uid } from "@/lib/cf";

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
  const cols = c.cfg!.cols.map((x) => x.key).filter((k) => k in body);
  const vals = cols.map((k) => {
    const t = c.cfg!.cols.find((x) => x.key === k)!.type; const v = body[k];
    if (t === "number") { if (v === "" || v == null) return null; const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new Error(`${k} must be ≥ 0`); return Math.round(n); }
    if (t === "bool") return v ? 1 : 0;
    return v == null ? null : String(v).slice(0, 1000);
  });
  try {
    if (body.id) await c.DB!.prepare(`UPDATE ${c.cfg!.table} SET ${cols.map((k) => `${k}=?`).join(",")} WHERE id=?`).bind(...vals, String(body.id)).run();
    else await c.DB!.prepare(`INSERT INTO ${c.cfg!.table} (id,${cols.join(",")}) VALUES (?,${cols.map(() => "?").join(",")})`).bind(uid(), ...vals).run();
    await c.DB!.prepare(`INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,?,?,?)`).bind(c.role, body.id ? "update" : "create", c.cfg!.table, String(body.id ?? ""), JSON.stringify(body).slice(0, 800)).run();
  } catch (e) { return NextResponse.json({ error: (e as Error).message.includes("UNIQUE") ? "Duplicate record" : (e as Error).message }, { status: 400 }); }
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request, { params }: { params: Promise<{ table: string }> }) {
  const c = await ctx(params, true); if (c.err) return c.err;
  if (c.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  if (c.cfg!.table === "bike_models") return NextResponse.json({ error: "Deactivate models instead of deleting" }, { status: 400 });
  const id = new URL(req.url).searchParams.get("id");
  await c.DB!.prepare(`DELETE FROM ${c.cfg!.table} WHERE id=?`).bind(id).run();
  await c.DB!.prepare(`INSERT INTO audit_logs (actor,action,entity,entity_id) VALUES ('admin','delete',?,?)`).bind(c.cfg!.table, id).run();
  return NextResponse.json({ ok: true });
}
