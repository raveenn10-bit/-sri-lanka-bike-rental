import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { ensureLateWaiverColumn } from "@/lib/lateWaiver";

export async function POST(req: Request) {
  const a = await getAccess();
  if (a?.role !== "admin") return NextResponse.json({ error: "Only the Admin can remove a late fee" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as { id?: string; waived?: boolean };
  await ensureLateWaiverColumn(DB);
  const row = (await DB.prepare("SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE b.id=?").bind(String(b.id)).all<BookingRow>()).results[0];
  if (!row) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  const waived = b.waived === true ? 1 : 0;
  const inv = computeInvoice({ ...row, late_waived: waived });
  // A returned rental is completed once nothing is owed (and the other way round if the fee is restored).
  const status = ["returned", "completed"].includes(row.status) ? (inv.balance <= 0 ? "completed" : "returned") : row.status;
  await DB.batch([
    DB.prepare("UPDATE bookings SET late_waived=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(waived, status, row.id),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'bookings',?,?)").bind(a.user, waived ? "late_fee_removed" : "late_fee_restored", row.id, JSON.stringify({ booking: row.booking_number, late_fee_lkr: row.late_fee_lkr })),
  ]);
  return NextResponse.json({ ok: true, waived, status, balance: inv.balance, total: inv.total });
}
