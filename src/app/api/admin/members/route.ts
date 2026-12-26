import { NextResponse } from "next/server";
import { can, getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
import { ADMIN_SKIP, consumeOtp, otpGate } from "@/lib/otp";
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
  const acc = await getAccess(); const newId = uid();
  if (!b.id) {
    if (b.customer_type === "local" && (!b.guarantor_name || !b.guarantor_phone)) return NextResponse.json({ error: "Local customers need a guarantor name and phone" }, { status: 400 });
    const err = await otpGate(DB, b.otp_id, b.phone, acc); if (err) return NextResponse.json({ error: err }, { status: 400 });
    if (b.customer_type === "local") { const e2 = await otpGate(DB, b.guarantor_otp_id, b.guarantor_phone, acc); if (e2) return NextResponse.json({ error: "Guarantor " + e2 }, { status: 400 }); }
  }
  const vals = F.map((k) => (b[k] ? String(b[k]).trim().slice(0, 300) : null));
  try {
    if (b.id) await DB.prepare(`UPDATE customers SET ${F.map((k) => `${k}=?`).join(",")} WHERE id=?`).bind(...vals, b.id).run();
    else {
      const skip = b.otp_id === ADMIN_SKIP, gSkip = b.customer_type === "local" && b.guarantor_otp_id === ADMIN_SKIP;
      await DB.batch([DB.prepare(`INSERT INTO customers (id,${F.join(",")},phone_verified,guarantor_verified) VALUES (?,${F.map(() => "?").join(",")},?,?)`).bind(newId, ...vals, skip ? 0 : 1, b.customer_type === "local" && !gSkip ? 1 : 0),
        ...(skip || gSkip ? [DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'otp_skipped','customers',?,?)").bind(acc?.user ?? "admin", newId, JSON.stringify({ customer: skip, guarantor: gSkip }))] : [])]);
    }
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
  const acc = await getAccess();
  if (!acc || (acc.role !== "admin" && !acc.perms.includes("customers") && !acc.perms.includes("pos"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as { id?: string; phone?: string; action: "ban" | "unban" | "change_phone"; reason?: string; field?: string; new_phone?: string; otp_id?: string; skip_otp?: boolean };
  if (!b.id && b.phone) b.id = (await DB.prepare("SELECT id FROM customers WHERE phone=? LIMIT 1").bind(b.phone).all<{ id: string }>()).results[0]?.id;
  if (!b.id && !(b.action === "change_phone" && b.phone)) return NextResponse.json({ error: "Customer record not found — register the customer first" }, { status: 404 });
  if (b.action === "change_phone") {
    // Correct a wrong customer / guarantor phone. The new number is verified by OTP (the Admin may skip, e.g. customer present without signal).
    const field = b.field === "guarantor_phone" ? "guarantor_phone" : "phone";
    const np = String(b.new_phone || "").replace(/[^\d+]/g, "");
    if (!/^(\+94|0)?7\d{8}$/.test(np) && !/^\+\d{8,15}$/.test(np)) return NextResponse.json({ error: "Enter a valid mobile number (e.g. 0771234567)" }, { status: 400 });
    if (!(b.skip_otp && acc.role === "admin")) { const err = await consumeOtp(DB, b.otp_id, np); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
    if (!b.id) { // online booking without a customer record: fix the open bookings only
      if (field !== "phone") return NextResponse.json({ error: "Customer record not found" }, { status: 404 });
      await DB.batch([DB.prepare("UPDATE bookings SET customer_phone=? WHERE status IN ('pending','approved','active','returned') AND customer_phone=?").bind(np, b.phone),
        DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'change_phone','bookings',?,?)").bind(acc.user, b.phone, JSON.stringify({ from: b.phone, to: np }))]);
      return NextResponse.json({ ok: true, phone: np });
    }
    const cur = (await DB.prepare("SELECT phone, guarantor_phone, nic FROM customers WHERE id=?").bind(b.id).all<{ phone: string; guarantor_phone: string; nic: string }>()).results[0];
    const old = field === "phone" ? cur?.phone : cur?.guarantor_phone;
    const st = [DB.prepare(`UPDATE customers SET ${field}=?${field === "phone" ? ", phone_verified=1" : ", guarantor_verified=1"} WHERE id=?`).bind(np, b.id),
      DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'customers',?,?)").bind(acc.user, `change_${field}`, b.id, JSON.stringify({ from: old, to: np, otp: !(b.skip_otp && acc.role === "admin") }))];
    // Open rentals follow the customer's new number so reminders and receipts reach them.
    if (field === "phone" && old) st.push(DB.prepare("UPDATE bookings SET customer_phone=? WHERE status IN ('pending','approved','active','returned') AND (customer_id=? OR customer_phone=?)").bind(np, b.id, old));
    await DB.batch(st);
    return NextResponse.json({ ok: true, phone: np });
  }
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
