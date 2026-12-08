import { NextResponse } from "next/server";
import { isAdmin, SECTIONS } from "@/lib/auth/requireAdmin";
import { hashPassword } from "@/lib/auth/session";
import { cfEnv, uid } from "@/lib/cf";

async function db() { if (!(await isAdmin())) return null; return (await cfEnv()).DB ?? null; }
export async function GET() {
  const DB = await db(); if (!DB) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { results } = await DB.prepare("SELECT id,full_name,username,role,phone,email,permissions,is_active,is_demo FROM staff ORDER BY created_at DESC").all();
  return NextResponse.json({ staff: results, sections: SECTIONS });
}
export async function POST(req: Request) {
  const DB = await db(); if (!DB) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const b = (await req.json()) as Record<string, unknown>;
  const username = String(b.username || "").trim();
  if (!b.full_name || !/^[a-zA-Z0-9_]{3,32}$/.test(username)) return NextResponse.json({ error: "Name and a username (3-32 letters/numbers/_) are required" }, { status: 400 });
  if (!b.id && String(b.password || "").length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  const perms = (Array.isArray(b.permissions) ? b.permissions : []).filter((p) => (SECTIONS as readonly string[]).includes(String(p))).join(",");
  const vals = [String(b.full_name), username, String(b.role || "employee"), b.phone ? String(b.phone) : null, b.email ? String(b.email) : null, perms, b.is_active === false ? 0 : 1];
  const pw = b.password ? await hashPassword(String(b.password)) : null;
  try {
    if (b.id) await DB.prepare(`UPDATE staff SET full_name=?,username=?,role=?,phone=?,email=?,permissions=?,is_active=?${pw ? ",password_hash=?" : ""} WHERE id=?`).bind(...vals, ...(pw ? [pw] : []), String(b.id)).run();
    else await DB.prepare("INSERT INTO staff (full_name,username,role,phone,email,permissions,is_active,password_hash,id) VALUES (?,?,?,?,?,?,?,?,?)").bind(...vals, pw, uid()).run();
    await DB.prepare("INSERT INTO audit_logs (actor,action,entity,detail) VALUES ('admin',?,'staff',?)").bind(b.id ? "update_staff" : "create_staff", `${username}: ${perms}`).run();
  } catch { return NextResponse.json({ error: "Username already taken" }, { status: 409 }); }
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const DB = await db(); if (!DB) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  await DB.prepare("DELETE FROM staff WHERE id=?").bind(new URL(req.url).searchParams.get("id")).run();
  return NextResponse.json({ ok: true });
}
