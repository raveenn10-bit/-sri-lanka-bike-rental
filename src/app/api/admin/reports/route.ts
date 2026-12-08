import { NextResponse } from "next/server";
import { staffRole } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
export async function GET() {
  if (!(await staffRole())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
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
    stockValue: await one(`SELECT COALESCE(SUM(qty*unit_cost_lkr),0) FROM spare_parts`),
  });
}
