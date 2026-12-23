import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { addDays, getLedger, isDay, slToday } from "@/lib/ledger";
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Company financial reports are Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const u = new URL(req.url);
  if (u.searchParams.get("daily")) {
    const qf = u.searchParams.get("from"), qt = u.searchParams.get("to");
    const to = isDay(qt) ? qt : slToday(); let from = isDay(qf) ? qf : addDays(to, -29);
    if (from > to) return NextResponse.json({ error: "The From date must be before the To date" }, { status: 400 });
    if (from < addDays(to, -365)) from = addDays(to, -365);
    const [l, nb] = await Promise.all([getLedger(DB, from, to),
      DB.prepare(`SELECT date(datetime(created_at,'+330 minutes')) d, COUNT(*) v FROM bookings WHERE date(datetime(created_at,'+330 minutes')) BETWEEN ? AND ? GROUP BY 1`).bind(from, to).all<{ d: string; v: number }>()]);
    const B = Object.fromEntries(nb.results.map((x) => [x.d, x.v]));
    const days = l.days.map((d) => ({ ...d, bookings: B[d.date] || 0 })).reverse();
    return NextResponse.json({ from, to, days, income: l.income, costs: l.costs, pending: l.pending });
  }
  const one = async (sql: string) => Object.values((await DB.prepare(sql).all<Record<string, number>>()).results[0] ?? { v: 0 })[0] ?? 0;
  return NextResponse.json({
    bookings: await one(`SELECT COUNT(*) FROM bookings`),
    active: await one(`SELECT COUNT(*) FROM bookings WHERE status='active'`),
    pending: await one(`SELECT COUNT(*) FROM bookings WHERE status='pending'`),
    collected: await one(`SELECT COALESCE(SUM(paid_lkr),0) FROM bookings`),
    expenses: await one(`SELECT COALESCE(SUM(amount_lkr),0) FROM expenses WHERE status='approved'`),
    workshop: await one(`SELECT COALESCE(SUM(parts_cost_lkr+labour_lkr),0) FROM job_cards`),
    customers: await one(`SELECT COUNT(*) FROM customers`),
    lowStock: await one(`SELECT COUNT(*) FROM spare_parts WHERE qty<=reorder_level`),
    monthly: (await DB.prepare(`SELECT substr(pickup_at,1,7) AS m, SUM(paid_lkr) AS revenue, COUNT(*) AS bookings FROM bookings GROUP BY m ORDER BY m DESC LIMIT 6`).all()).results.reverse(),
    byModel: (await DB.prepare(`SELECT m.name, COUNT(b.id) AS bookings, COALESCE(SUM(b.paid_lkr),0) AS revenue FROM bike_models m LEFT JOIN bookings b ON b.model_id=m.id GROUP BY m.id ORDER BY revenue DESC`).all()).results,
    outstanding: await one(`SELECT COUNT(*) FROM bookings WHERE status IN ('active','returned') AND paid_lkr < estimated_rental_lkr`),
    partsSales: await one(`SELECT COALESCE(SUM(total_lkr),0) FROM part_sales`),
    partsProfit: await one(`SELECT COALESCE(SUM(total_lkr-cost_lkr),0) FROM part_sales`),
    stockValue: await one(`SELECT COALESCE(SUM(qty*unit_cost_lkr),0) FROM spare_parts`),
  });
}
