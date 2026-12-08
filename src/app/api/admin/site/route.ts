import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { getSite, SITE_FIELDS } from "@/lib/site";
import { cfEnv } from "@/lib/cf";
export async function GET() { if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 }); return NextResponse.json({ site: await getSite(), fields: SITE_FIELDS }); }
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const stmts = SITE_FIELDS.filter((f) => f.key in b).map((f) => DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES (?,?,?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value")
    .bind(`site.${f.key}`, `site.${f.key}`, String(b[f.key]).slice(0, 500)));
  stmts.push(DB.prepare("INSERT INTO audit_logs (actor,action,entity) VALUES ('admin','update_website','settings')"));
  await DB.batch(stmts);
  return NextResponse.json({ ok: true });
}
