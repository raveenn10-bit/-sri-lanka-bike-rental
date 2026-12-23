import { NextResponse } from "next/server";
import { can, getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { addDays, getLedger, isDay, slToday } from "@/lib/ledger";
import { normPlate } from "@/lib/rental";

// Daily / weekly income in Sri Lanka time, sales in time order, costs and returns of the day — with bike numbers.
export async function GET(req: Request) {
  if (!(await getAccess())) return NextResponse.json({ error: "Your login has expired — please sign in again" }, { status: 401 });
  if (!(await can("finance"))) return NextResponse.json({ error: "Your account does not have Finance access — ask the Admin" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const q = new URL(req.url).searchParams.get("date"); const date = isDay(q) ? q : slToday();
  const dow = (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7; // Monday = 0
  const weekStart = addDays(date, -dow), weekEnd = addDays(weekStart, 6);
  const [l, rets] = await Promise.all([getLedger(DB, weekStart, weekEnd),
    DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id
      WHERE b.actual_return_at IS NOT NULL AND date(datetime(b.actual_return_at, '+330 minutes'))=? ORDER BY b.actual_return_at`).bind(date).all<BookingRow & { model_name: string }>()]);
  const returns = rets.results.map((b) => { const i = computeInvoice(b); return { plate: b.unit_plate ? normPlate(b.unit_plate) : "", bike: b.model_name, customer: b.customer_name, booking: b.booking_number, at: b.actual_return_at, total: i.total, paid: b.paid_lkr, balance: i.balance, status: b.status, rating: b.rating ?? null }; });
  const sum = (k: "rentals" | "parts_sales" | "income" | "parts" | "garage" | "expenses" | "cost" | "net") => l.days.reduce((a, x) => a + x[k], 0);
  return NextResponse.json({ date, weekStart, weekEnd, today: l.days.find((x) => x.date === date),
    week: { rentals: sum("rentals"), income: sum("income"), parts: sum("parts"), garage: sum("garage"), expenses: sum("expenses"), cost: sum("cost"), net: sum("net") },
    days: l.days, sales: l.income.filter((x) => x.date === date), costs: l.costs.filter((x) => x.date === date), pending: l.pending.filter((x) => x.date === date), returns });
}
