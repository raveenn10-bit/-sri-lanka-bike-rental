import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
import { consumeOtp } from "@/lib/otp";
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
  if (!b.id) { const err = await consumeOtp(DB, b.otp_id, b.phone); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
  const vals = F.map((k) => (b[k] ? String(b[k]).trim().slice(0, 300) : null));
  try {
    if (b.id) await DB.prepare(`UPDATE customers SET ${F.map((k) => `${k}=?`).join(",")} WHERE id=?`).bind(...vals, b.id).run();
    else await DB.prepare(`INSERT INTO customers (id,${F.join(",")}) VALUES (?,${F.map(() => "?").join(",")})`).bind(uid(), ...vals).run();
  } catch { return NextResponse.json({ error: "A member with this NIC already exists" }, { status: 409 }); }
  return NextResponse.json({ ok: true });
}

// Admin only: delete a customer and their private documents. Bookings/invoices are kept for accounting.
export async function DELETE(req: Request) {
  const { isAdmin } = await import("@/lib/auth/requireAdmin");
  if (!(await isAdmin())) return NextResponse.json({ error: "Only the admin can delete customers" }, { status: 403 });
  const { DB, PRIVATE_STORAGE } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const c = (await DB.prepare("SELECT * FROM customers WHERE id=?").bind(id).all<Record<string, string | null>>()).results[0];
  if (!c) return NextResponse.json({ error: "Customer not found" }, { status: 404 });
  for (const [k, v] of Object.entries(c)) if (k.endsWith("_key") && v) await (PRIVATE_STORAGE as unknown as { delete?: (k: string) => Promise<void> })?.delete?.(v).catch(() => null);
  await DB.batch([DB.prepare("DELETE FROM customers WHERE id=?").bind(id),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES ('admin','delete_customer','customers',?,?)").bind(id, `${c.full_name} / ${c.nic ?? ""}`)]);
  return NextResponse.json({ ok: true });
}
