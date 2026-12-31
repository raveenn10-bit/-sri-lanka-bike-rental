import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { addDays, isDay, slToday } from "@/lib/ledger";
import { normPlate } from "@/lib/rental";

// Bikes expected back on a day (Sri Lanka time), overdue bikes, bikes already returned that day, and a 14-day count.
const DUE = "date(datetime(b.return_at,'+330 minutes'))";
export async function GET(req: Request) {
  const a = await getAccess();
  if (!a) return NextResponse.json({ error: "Your login has expired — please sign in again" }, { status: 401 });
  if (a.role !== "admin" && !a.perms.includes("pos") && !a.perms.includes("rentals")) return NextResponse.json({ error: "No access to rentals" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const q = new URL(req.url).searchParams.get("date"); const today = slToday(); const date = isDay(q) ? q : today;
  const base = `SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE `;
  type Row = BookingRow & { model_name: string };
  const [due, over, back, cnt] = await Promise.all([
    DB.prepare(`${base} b.status='active' AND ${DUE}=? ORDER BY b.return_at`).bind(date).all<Row>(),
    DB.prepare(`${base} b.status='active' AND ${DUE}<? ORDER BY b.return_at`).bind(today).all<Row>(),
    DB.prepare(`${base} b.status IN ('returned','completed') AND b.actual_return_at IS NOT NULL AND date(datetime(b.actual_return_at,'+330 minutes'))=? ORDER BY b.actual_return_at`).bind(date).all<Row>(),
    DB.prepare(`SELECT ${DUE} d, COUNT(*) n FROM bookings b WHERE b.status='active' AND ${DUE} BETWEEN ? AND ? GROUP BY 1`).bind(today, addDays(today, 13)).all<{ d: string; n: number }>(),
  ]);
  const now = Date.now();
  const map = (b: Row) => { const i = computeInvoice(b); return { id: b.id, booking: b.booking_number, plate: b.unit_plate ? normPlate(b.unit_plate) : "", bike: b.model_name, customer: b.customer_name || "", phone: b.customer_phone || "",
    pickup_at: b.pickup_at, return_at: b.return_at, actual_return_at: b.actual_return_at || null, dropoff: b.dropoff_location || "", total: i.total, paid: b.paid_lkr || 0, balance: i.balance, waived: !!b.late_waived, late: b.status === "active" && Date.parse(b.return_at) < now }; };
  const C = Object.fromEntries(cnt.results.map((x) => [x.d, x.n]));
  return NextResponse.json({ date, today, due: due.results.map(map), overdue: over.results.filter((b) => !due.results.some((d) => d.id === b.id)).map(map), returned: back.results.map(map),
    days: Array.from({ length: 14 }, (_, k) => addDays(today, k)).map((d) => ({ day: d, n: C[d] || 0 })) }, { headers: { "Cache-Control": "no-store" } });
}
