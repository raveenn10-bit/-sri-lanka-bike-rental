import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { toIsoSL } from "@/lib/time";

// Public: how many of each bike are free for the customer's dates (confirmed bookings + active rentals hold bikes).
export async function GET(req: Request) {
  const u = new URL(req.url);
  const from = toIsoSL(u.searchParams.get("from")), to = toIsoSL(u.searchParams.get("to"));
  if (!from || !to || new Date(to) <= new Date(from)) return NextResponse.json({ models: [] });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ models: [] });
  const { results } = await DB.prepare(`SELECT m.id, m.available_quantity AS total,
      (SELECT COUNT(*) FROM bookings b WHERE b.model_id=m.id AND b.status IN ('approved','active') AND b.pickup_at < ? AND b.return_at > ?) AS booked
    FROM bike_models m WHERE m.is_active=1`).bind(to, from).all<{ id: string; total: number; booked: number }>();
  return NextResponse.json({ models: results.map((m) => ({ id: m.id, free: Math.max(0, m.total - m.booked) })) }, { headers: { "Cache-Control": "no-store" } });
}
