import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
const F = ["full_name", "nic", "phone", "whatsapp", "email", "address", "id_front_key", "id_back_key", "licence_key", "licence_back_key", "bill_key", "guarantor_id_front_key", "guarantor_id_back_key", "guarantor_name", "guarantor_nic", "guarantor_phone"] as const;

export async function GET() {
  if (!(await can("customers")) && !(await can("pos"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const { results } = await DB.prepare(`SELECT c.*, (SELECT COUNT(*) FROM bookings b WHERE b.customer_nic=c.nic OR b.customer_phone=c.phone) AS bookings FROM customers c ORDER BY c.created_at DESC`).all();
  return NextResponse.json({ members: results });
}
export async function POST(req: Request) {
  if (!(await can("customers")) && !(await can("pos"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  if (!b.full_name || !b.phone) return NextResponse.json({ error: "Name and phone are required" }, { status: 400 });
  if (b.nic) b.nic = String(b.nic).trim().toUpperCase();
  const vals = F.map((k) => (b[k] ? String(b[k]).trim().slice(0, 300) : null));
  try {
    if (b.id) await DB.prepare(`UPDATE customers SET ${F.map((k) => `${k}=?`).join(",")} WHERE id=?`).bind(...vals, b.id).run();
    else await DB.prepare(`INSERT INTO customers (id,${F.join(",")}) VALUES (?,${F.map(() => "?").join(",")})`).bind(uid(), ...vals).run();
  } catch { return NextResponse.json({ error: "A member with this NIC already exists" }, { status: 409 }); }
  return NextResponse.json({ ok: true });
}
