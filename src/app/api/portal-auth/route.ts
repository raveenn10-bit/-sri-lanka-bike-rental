import { NextResponse } from "next/server";
import { COOKIE, SESSION_MAX_AGE, checkCredentials, createToken, type Portal } from "@/lib/auth/session";

export async function POST(req: Request) {
  const { portal, username, password, action } = (await req.json().catch(() => ({}))) as Record<string, string>;
  if (portal !== "admin" && portal !== "erp") return NextResponse.json({ error: "Invalid portal" }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  if (action === "logout") { res.cookies.delete(COOKIE(portal as Portal)); return res; }
  if (!checkCredentials(String(username || ""), String(password || "")))
    return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  res.cookies.set(COOKIE(portal as Portal), await createToken(portal as Portal, username), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE,
  });
  return res;
}
