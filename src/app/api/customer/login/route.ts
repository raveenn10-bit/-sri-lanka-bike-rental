import { NextResponse } from "next/server";
import { COOKIE, SESSION_MAX_AGE, createToken } from "@/lib/auth/session";
import { norm } from "@/lib/auth/customer";
import { cfEnv } from "@/lib/cf";
// Customers sign in with full name + NIC. Only customers registered by staff in the ERP can sign in.
export async function POST(req: Request) {
  const { name = "", nic = "", action } = (await req.json().catch(() => ({}))) as Record<string, string>;
  const res = NextResponse.json({ ok: true });
  if (action === "logout") { res.cookies.delete(COOKIE("customer")); return res; }
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  await new Promise((r) => setTimeout(r, 400)); // slow down guessing
  const n = String(nic).trim().toUpperCase().replace(/\s/g, "");
  const row = n.length >= 6 ? (await DB.prepare("SELECT id, full_name FROM customers WHERE UPPER(REPLACE(nic,' ',''))=?").bind(n).all<{ id: string; full_name: string }>()).results[0] : null;
  const a = norm(name), b = row ? norm(row.full_name) : "";
  const ok = row && a.length >= 3 && (a === b || b.startsWith(a + " ") || b.split(" ")[0] === a);
  if (!ok) return NextResponse.json({ error: "We couldn't find an account with that name and NIC. Please contact us or request an account." }, { status: 401 });
  res.cookies.set(COOKIE("customer"), await createToken("customer", row!.id), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: SESSION_MAX_AGE });
  return res;
}
