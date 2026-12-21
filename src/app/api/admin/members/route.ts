import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
import { consumeOtp } from "@/lib/otp";
const F = ["full_name", "nic", "phone", "whatsapp", "email", "address", "id_front_key", "id_back_key", "licence_key", "licence_back_key", "bill_key", "guarantor_id_front_key", "guarantor_id_back_key", "guarantor_name", "guarantor_nic", "guarantor_phone", "customer_type", "photo_key"] as const;

export async function GET() {
  if (!(await can("customers")) && !(await can("pos"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const { results } = await DB.prepare(`SELECT c.*, (SELECT COUNT(*) FROM bookings b WHERE b.customer_nic=c.nic OR b.customer_phone=c.phone) AS bookings,
    (SELECT ROUND(AVG(rating),1) FROM bookings b WHERE b.rating IS NOT NULL AND (b.customer_id=c.id OR b.customer_nic=c.nic OR b.customer_phone=c.phone)) AS avg_rating,
    (SELECT COUNT(rating) FROM bookings b WHERE b.rating IS NOT NULL AND (b.customer_id=c.id OR b.customer_nic=c.nic OR b.customer_phone=c.phone)) AS ratings FROM customers c ORDER BY c.created_at DESC`).all();
  return NextResponse.json({ members: results });
}
export async function POST(req: Request) {
  if (!(await can("customers")) && !(await can("pos"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  if (!b.full_name || !b.phone) return NextResponse.json({ error: "Name and phone are required" }, { status: 400 });
  if (b.nic) b.nic = String(b.nic).trim().toUpperCase();
  b.customer_type = b.customer_type === "foreign" ? "foreign" : "local";
  if (!b.id) {
    if (b.customer_type === "local" && (!b.guarantor_name || !b.guarantor_phone)) return NextResponse.json({ error: "Local customers need a guarantor name and phone" }, { status: 400 });
    const err = await consumeOtp(DB, b.otp_id, b.phone); if (err) return NextResponse.json({ error: err }, { status: 400 });
    if (b.customer_type === "local") { const e2 = await consumeOtp(DB, b.guarantor_otp_id, b.guarantor_phone); if (e2) return NextResponse.json({ error: "Guarantor " + e2 }, { status: 400 }); }
  }
  const vals = F.map((k) => (b[k] ? String(b[k]).trim().slice(0, 300) : null));
  try {
    if (b.id) await DB.prepare(`UPDATE customers SET ${F.map((k) => `${k}=?`).join(",")} WHERE id=?`).bind(...vals, b.id).run();
    else await DB.prepare(`INSERT INTO customers (id,${F.join(",")},phone_verified,guarantor_verified) VALUES (?,${F.map(() => "?").join(",")},1,?)`).bind(uid(), ...vals, b.customer_type === "local" ? 1 : 0).run();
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

// Ban / unban. Any user with customer or POS access can ban (with a reason); only the admin can remove a ban.
export async function PATCH(req: Request) {
  const { getAccess } = await import("@/lib/auth/requireAdmin");
  const acc = await getAccess();
  if (!acc || (acc.role !== "admin" && !acc.perms.includes("customers") && !acc.perms.includes("pos"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as { id?: string; phone?: string; action: "ban" | "unban"; reason?: string };
  if (!b.id && b.phone) b.id = (await DB.prepare("SELECT id FROM customers WHERE phone=? LIMIT 1").bind(b.phone).all<{ id: string }>()).results[0]?.id;
  if (!b.id) return NextResponse.json({ error: "Customer record not found — register the customer first" }, { status: 404 });
  if (b.action === "ban") {
    if (!b.reason || b.reason.trim().length < 3) return NextResponse.json({ error: "Enter the reason for blacklisting" }, { status: 400 });
    await DB.prepare("UPDATE customers SET is_banned=1, ban_reason=?, banned_at=CURRENT_TIMESTAMP, banned_by=? WHERE id=?").bind(b.reason.trim().slice(0, 500), acc.user, b.id).run();
  } else {
    if (acc.role !== "admin") return NextResponse.json({ error: "Only the Admin can remove a customer from the blacklist" }, { status: 403 });
    await DB.prepare("UPDATE customers SET is_banned=0 WHERE id=?").bind(b.id).run();
  }
  await DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'customers',?,?)").bind(acc.user, b.action, b.id, b.reason || "").run();
  return NextResponse.json({ ok: true });
}
