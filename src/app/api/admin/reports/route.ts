import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Company financial reports are Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const u = new URL(req.url);
  if (u.searchParams.get("daily")) {
    const from = u.searchParams.get("from") || new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
    const to = u.searchParams.get("to") || new Date().toISOString().slice(0, 10);
    const q = (sql: string) => DB.prepare(sql).bind(from, to).all<{ d: string; v: number; c?: number }>().then((r) => r.results);
    const [rent, parts, partsCost, exp, ws, newB] = await Promise.all([
      q(`SELECT substr(datetime(created_at,'+5 hours','+30 minutes'),1,10) d, SUM(CASE WHEN kind='refund' THEN -amount_lkr ELSE amount_lkr END) v FROM payments WHERE status='confirmed' AND kind<>'deposit' AND d BETWEEN ? AND ? GROUP BY d`),
      q(`SELECT substr(datetime(created_at,'+5 hours','+30 minutes'),1,10) d, SUM(total_lkr) v, COUNT(*) c FROM part_sales WHERE d BETWEEN ? AND ? GROUP BY d`),
      q(`SELECT substr(datetime(created_at,'+5 hours','+30 minutes'),1,10) d, SUM(cost_lkr) v FROM part_sales WHERE d BETWEEN ? AND ? GROUP BY d`),
      q(`SELECT expense_date d, SUM(amount_lkr) v FROM expenses WHERE status='approved' AND d BETWEEN ? AND ? GROUP BY d`),
      q(`SELECT job_date d, SUM(COALESCE(parts_cost_lkr,0)+COALESCE(labour_lkr,0)) v FROM job_cards WHERE d BETWEEN ? AND ? GROUP BY d`),
      q(`SELECT substr(datetime(created_at,'+5 hours','+30 minutes'),1,10) d, COUNT(*) v FROM bookings WHERE d BETWEEN ? AND ? GROUP BY d`),
    ]);
    const m = (a: { d: string; v: number }[]) => Object.fromEntries(a.map((x) => [x.d, Number(x.v) || 0]));
    const R = m(rent), P = m(parts), PC = m(partsCost), E = m(exp), W = m(ws), B = m(newB);
    const days = [];
    for (let t = new Date(to + "T00:00:00Z").getTime(); t >= new Date(from + "T00:00:00Z").getTime(); t -= 864e5) {
      const d = new Date(t).toISOString().slice(0, 10);
      const income = (R[d] || 0) + (P[d] || 0), cost = (PC[d] || 0) + (E[d] || 0) + (W[d] || 0);
      days.push({ date: d, bookings: B[d] || 0, rental_income: R[d] || 0, parts_sales: P[d] || 0, parts_cost: PC[d] || 0, expenses: E[d] || 0, workshop: W[d] || 0, income, cost, net: income - cost });
      if (days.length > 366) break;
    }
    return NextResponse.json({ from, to, days });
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
