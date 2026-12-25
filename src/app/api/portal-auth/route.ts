import { NextResponse } from "next/server";
import { adminCreds, checkAdminLogin } from "@/lib/auth/adminCreds";
import { COOKIE, SESSION_MAX_AGE, createToken, verifyPassword, type Portal } from "@/lib/auth/session";
import { cfEnv } from "@/lib/cf";

export async function POST(req: Request) {
  const { portal, username = "", password = "", action } = (await req.json().catch(() => ({}))) as Record<string, string>;
  if (portal !== "admin" && portal !== "erp") return NextResponse.json({ error: "Invalid portal" }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  if (action === "logout") { res.cookies.delete(COOKIE("admin")); res.cookies.delete(COOKIE("erp")); return res; }
  // One sign-in for everyone: the account decides whether this is an admin or a staff session.
  let ok = await checkAdminLogin(username, password);
  const kind: Portal = ok ? "admin" : "erp";
  if (!ok && username !== (await adminCreds()).username && /^[a-zA-Z0-9_]{3,32}$/.test(username)) {
    const { DB } = await cfEnv();
    const row = DB ? (await DB.prepare("SELECT password_hash FROM staff WHERE username=? AND is_active=1").bind(username).all<{ password_hash: string }>()).results[0] : null;
    ok = await verifyPassword(password, row?.password_hash);
  }
  if (!ok) return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  res.cookies.delete(COOKIE(kind === "admin" ? "erp" : "admin")); // never keep the previous person's rights on a shared computer
  res.cookies.set(COOKIE(kind), await createToken(kind, username), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE,
  });
  return res;
}
