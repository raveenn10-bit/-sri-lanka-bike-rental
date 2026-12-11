import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { adminCreds, checkAdminLogin } from "@/lib/auth/adminCreds";
import { hashPassword } from "@/lib/auth/session";
import { cfEnv } from "@/lib/cf";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  return NextResponse.json({ username: (await adminCreds()).username });
}
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const cur = await adminCreds();
  if (!(await checkAdminLogin(cur.username, b.current_password || ""))) return NextResponse.json({ error: "Current password is wrong" }, { status: 400 });
  const username = (b.username || cur.username).trim();
  if (!/^[A-Za-z0-9_.@-]{3,40}$/.test(username)) return NextResponse.json({ error: "Username: 3-40 letters/numbers (no spaces)" }, { status: 400 });
  if (b.new_password && (b.new_password.length < 8 || !/[A-Za-z]/.test(b.new_password) || !/\d/.test(b.new_password))) return NextResponse.json({ error: "New password must be at least 8 characters with letters and numbers" }, { status: 400 });
  const set = (k: string, v: string) => DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES (?,?,?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value").bind(k, k, v);
  const st = [set("admin.username", username)];
  if (b.new_password) st.push(set("admin.password_hash", await hashPassword(b.new_password)));
  st.push(DB.prepare("INSERT INTO audit_logs (actor,action,entity,detail) VALUES ('admin','change_admin_credentials','settings',?)").bind(b.new_password ? "username+password" : "username"));
  await DB.batch(st);
  return NextResponse.json({ ok: true });
}
