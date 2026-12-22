import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";

// Daily / weekly income in Sri Lanka time, sales in time order, returns of the day — with bike numbers, not codes.
const SL = (col: string) => `date(datetime(${col}, '+330 minutes'))`;
const slToday = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);

export async function GET(req: Request) {
  if (!(await can("finance"))) return NextResponse.json({ error: "No finance access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(new URL(req.url).searchParams.get("date") || "") ? new URL(req.url).searchParams.get("date")! : slToday();
  const d = new Date(date + "T00:00:00Z"); const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  const weekStart = new Date(d.getTime() - dow * 864e5).toISOString().slice(0, 10), weekEnd = new Date(d.getTime() + (6 - dow) * 864e5).toISOString().slice(0, 10);

  const [pay, parts, exp, rets, wk, wkParts, wkExp] = await Promise.all([
    DB.prepare(`SELECT p.created_at, p.amount_lkr, p.method, p.kind, p.reference, b.booking_number, b.unit_plate, b.customer_name, m.name AS bike
      FROM payments p LEFT JOIN bookings b ON b.id=p.booking_id LEFT JOIN bike_models m ON m.id=b.model_id WHERE ${SL("p.created_at")}=? AND COALESCE(p.status,'confirmed')='confirmed' ORDER BY p.created_at`).bind(date).all(),
    DB.prepare(`SELECT created_at, total_lkr, method, sale_no, customer_name, items FROM part_sales WHERE ${SL("created_at")}=? ORDER BY created_at`).bind(date).all(),
    DB.prepare(`SELECT created_at, category, description, amount_lkr FROM expenses WHERE COALESCE(expense_date, ${SL("created_at")})=? ORDER BY created_at`).bind(date).all(),
    DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id
      WHERE b.actual_return_at IS NOT NULL AND date(datetime(b.actual_return_at, '+330 minutes'))=? ORDER BY b.actual_return_at`).bind(date).all<BookingRow & { model_name: string }>(),
    DB.prepare(`SELECT ${SL("created_at")} AS day, SUM(amount_lkr) AS total, COUNT(*) AS n FROM payments WHERE ${SL("created_at")} BETWEEN ? AND ? AND COALESCE(status,'confirmed')='confirmed' GROUP BY day`).bind(weekStart, weekEnd).all<{ day: string; total: number; n: number }>(),
    DB.prepare(`SELECT ${SL("created_at")} AS day, SUM(total_lkr) AS total, COUNT(*) AS n FROM part_sales WHERE ${SL("created_at")} BETWEEN ? AND ? GROUP BY day`).bind(weekStart, weekEnd).all<{ day: string; total: number; n: number }>(),
    DB.prepare(`SELECT COALESCE(expense_date, ${SL("created_at")}) AS day, SUM(amount_lkr) AS total FROM expenses WHERE COALESCE(expense_date, ${SL("created_at")}) BETWEEN ? AND ? GROUP BY day`).bind(weekStart, weekEnd).all<{ day: string; total: number }>(),
  ]);

  const kindLabel: Record<string, string> = { advance: "Advance (rental start)", balance: "Final payment (return)", partial: "Part payment / extension" };
  const sales = [
    ...pay.results.map((r: Record<string, unknown>) => ({ at: r.created_at, type: "Rental", what: kindLabel[String(r.kind)] || String(r.kind || "Payment"), plate: r.unit_plate || "—", bike: r.bike || "", customer: r.customer_name || "", ref: r.booking_number || r.reference, method: r.method, amount: Number(r.amount_lkr) })),
    ...parts.results.map((r: Record<string, unknown>) => { let items = ""; try { items = (JSON.parse(String(r.items)) as { name: string; qty: number }[]).map((i) => `${i.name} ×${i.qty}`).join(", "); } catch {}
      return { at: r.created_at, type: "Parts", what: items || "Parts sale", plate: "—", bike: "", customer: r.customer_name || "Walk-in", ref: r.sale_no, method: r.method, amount: Number(r.total_lkr) }; }),
  ].sort((a, b) => String(a.at).localeCompare(String(b.at)));

  const returns = rets.results.map((b) => { const i = computeInvoice(b); return { plate: b.unit_plate || "—", bike: b.model_name, customer: b.customer_name, booking: b.booking_number, at: b.actual_return_at, total: i.total, paid: b.paid_lkr, balance: i.balance, status: b.status, rating: (b as { rating?: number }).rating ?? null }; });
  const days = Array.from({ length: 7 }, (_, k) => new Date(new Date(weekStart + "T00:00:00Z").getTime() + k * 864e5).toISOString().slice(0, 10)).map((day) => {
    const r = wk.results.find((x) => x.day === day)?.total || 0, p = wkParts.results.find((x) => x.day === day)?.total || 0, e = wkExp.results.find((x) => x.day === day)?.total || 0;
    return { day, rentals: r, parts: p, income: r + p, expenses: e, net: r + p - e };
  });
  const sum = (k: "rentals" | "parts" | "income" | "expenses" | "net") => days.reduce((a, x) => a + x[k], 0);
  const today = days.find((x) => x.day === date)!;
  return NextResponse.json({ date, weekStart, weekEnd, today, week: { rentals: sum("rentals"), parts: sum("parts"), income: sum("income"), expenses: sum("expenses"), net: sum("net") }, days, sales, returns, expenses: exp.results });
}
