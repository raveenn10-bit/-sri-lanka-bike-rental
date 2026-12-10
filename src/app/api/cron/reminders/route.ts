import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { autoSms } from "@/lib/sms";
// Runs every 15 min (Worker cron). Sends ONE reminder per active rental when its due time is ≤ 6 hours away.
export async function POST(req: Request) {
  const env = await cfEnv();
  if (!env.CRON_SECRET || req.headers.get("x-cron-secret") !== env.CRON_SECRET) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const DB = env.DB; if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const now = new Date(), until = new Date(now.getTime() + 6 * 3.6e6);
  const { results } = await DB.prepare(`SELECT b.id, b.customer_name, b.customer_phone, b.return_at, b.booking_number, b.unit_plate, m.name AS bike FROM bookings b JOIN bike_models m ON m.id=b.model_id
    WHERE b.status='active' AND b.reminder_sent_at IS NULL AND b.return_at > ? AND b.return_at <= ?`).bind(now.toISOString(), until.toISOString()).all<{ id: string; customer_name: string; customer_phone: string; return_at: string; booking_number: string; unit_plate: string | null; bike: string }>();
  let sent = 0;
  for (const r of results) {
    // claim first so overlapping runs never double-send
    const claim = await DB.prepare("UPDATE bookings SET reminder_sent_at=CURRENT_TIMESTAMP WHERE id=? AND reminder_sent_at IS NULL").bind(r.id).run();
    if (!claim.meta.changes) continue;
    const t = new Date(r.return_at);
    await autoSms(DB, "due_reminder", r.customer_phone, { name: r.customer_name, bike: r.bike, plate: r.unit_plate || "", booking: r.booking_number,
      return_time: t.toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit" }), return_date: t.toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" }) });
    sent++;
  }
  return NextResponse.json({ ok: true, checked: results.length, sent });
}
