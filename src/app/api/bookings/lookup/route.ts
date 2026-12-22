import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { toIntl } from "@/lib/sms";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";

// Public "My booking": needs both the booking number and the phone used to book. Returns only that booking's own details.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const no = String(u.searchParams.get("no") || "").trim().toUpperCase(), phone = toIntl(String(u.searchParams.get("phone") || ""));
  if (!/^BK-\d{8}-[A-Z0-9]{5}$/.test(no) || !/^94\d{9}$/.test(phone)) return NextResponse.json({ error: "Enter your booking number (e.g. BK-20270110-AB12C) and the phone number you booked with" }, { status: 400 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const b = (await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE b.booking_number=?`).bind(no).all<BookingRow & { model_name: string; status: string }>()).results[0];
  if (!b || toIntl(b.customer_phone || "") !== phone) return NextResponse.json({ error: "No booking found with these details" }, { status: 404 });
  const i = computeInvoice(b);
  const r = b as Record<string, unknown>;
  return NextResponse.json({ booking: {
    booking_number: b.booking_number, name: b.customer_name, bike: b.model_name, status: b.status, plan: b.rental_plan, pickup_at: b.pickup_at, return_at: b.return_at,
    pickup_location: r.pickup_location || "Our office (Pannipitiya)", dropoff_location: r.dropoff_location || "Our office (Pannipitiya)", plate: b.status === "active" ? b.unit_plate : null,
    total: Number.isFinite(i.total) ? i.total : r.estimated_rental_lkr, paid: b.paid_lkr || 0, deposit: b.deposit_lkr || 0 } }, { headers: { "Cache-Control": "no-store" } });
}
