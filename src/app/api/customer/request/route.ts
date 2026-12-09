import { NextResponse } from "next/server";
import { cfEnv, uid } from "@/lib/cf";
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as Record<string, string>;
  if (!b.full_name?.trim() || !/^\+?\d[\d\s-]{8,14}$/.test(String(b.phone || "").trim())) return NextResponse.json({ error: "Please enter your name and a valid phone number" }, { status: 400 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  await DB.prepare("INSERT INTO customer_requests (id,full_name,nic,phone,email,message) VALUES (?,?,?,?,?,?)")
    .bind(uid(), b.full_name.trim().slice(0, 120), (b.nic || "").trim().toUpperCase().slice(0, 20) || null, b.phone.trim().slice(0, 20), (b.email || "").slice(0, 120) || null, (b.message || "").slice(0, 500) || null).run();
  return NextResponse.json({ ok: true });
}
