import { ensureLateWaiverColumn } from "@/lib/lateWaiver";
import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { autoSms } from "@/lib/sms";
import { parseSL } from "@/lib/time";
import { RENTAL_RULES } from "@/lib/constants/business";

// Runs every 15 min from the Worker cron (worker.ts → scheduled()).
//  1) due_reminder: SMS ~6 hours before the return time (once).
//     due_reminder_3h: second SMS ~3 hours before the return time (once).
//  2) late_notice: after the 1-hour grace, one SMS for every new 24h late period, with the late charge so far.
const H = 3.6e6;
const fmtTime = (d: Date) => d.toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit" });
const fmtDate = (d: Date) => d.toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

type Row = { id: string; customer_name: string; customer_phone: string; return_at: string; booking_number: string; unit_plate: string | null; bike: string; reminder_sent_at: string | null; reminder3_sent_at: string | null; late_notices_sent: number; late_rate_lkr?: number | null };

function authorised(req: Request, secret?: string) {
  const h = req.headers.get("x-cron-secret");
  if (!h) return false;
  if (secret && h === secret) return true;
  const internal = (globalThis as { __SLBR_CRON_TOKEN__?: string }).__SLBR_CRON_TOKEN__; // set by worker.ts scheduled(), same isolate only
  return !!internal && h === internal;
}

export async function POST(req: Request) {
  const env = await cfEnv();
  if (!authorised(req, env.CRON_SECRET as string | undefined)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const DB = env.DB; if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });

  // one-time, idempotent schema/template setup (safe to run every time)
  await DB.prepare("ALTER TABLE bookings ADD COLUMN late_notices_sent INTEGER NOT NULL DEFAULT 0").run().catch(() => null);
  await DB.prepare("UPDATE sms_templates SET body=replace(body,'Rs.3,000 per 24h','Rs.{late_rate} per 24h') WHERE id='late_notice'").run().catch(() => null);
  await DB.prepare("UPDATE sms_templates SET body=replace(body,'Rs.3,000 per 24 hours','Rs.{late_rate} per 24 hours') WHERE id IN ('due_reminder','due_reminder_3h')").run().catch(() => null);
  await DB.prepare("ALTER TABLE bookings ADD COLUMN reminder3_sent_at TEXT").run().catch(() => null);
  await DB.prepare(`INSERT OR IGNORE INTO sms_templates (id,name,body,auto_send,sort) VALUES ('due_reminder_3h','Due time reminder (3h before)',
    'Dear {name}, reminder: your {bike} {plate} rental ({booking}) is due in 3 hours, today at {return_time}. Please hand over the bike or make payment before this time. If not, action will be taken as per your rental agreement and late charges of Rs.3,000 per 24 hours will apply. Call 0774578474 - SLB Rentals',1,4)`).run().catch(() => null);
  await DB.prepare(`INSERT OR IGNORE INTO sms_templates (id,name,body,auto_send,sort) VALUES ('late_notice','Late return notice (auto, every 24h overdue)',
    'Dear {name}, your {bike} {plate} rental ({booking}) was due on {return_date} and is now {days_late} day(s) late. Late charges so far: Rs.{late_charge} (Rs.3,000 per 24h). Please return the bike or call 0774578474 - SLB Rentals',1,9)`).run().catch(() => null);

  await ensureLateWaiverColumn(DB);
  const now = Date.now();
  const { results } = await DB.prepare(`SELECT b.id, b.customer_name, b.customer_phone, b.return_at, b.booking_number, b.unit_plate, b.reminder_sent_at, b.reminder3_sent_at, b.late_notices_sent, b.late_rate_lkr, b.late_waived, m.name AS bike
    FROM bookings b JOIN bike_models m ON m.id=b.model_id
    WHERE b.status='active' AND b.customer_phone IS NOT NULL AND b.customer_phone<>''`).all<Row>();

  let reminders = 0, lateNotices = 0;
  for (const r of results) {
    const due = parseSL(r.return_at); // handles both ISO and old "YYYY-MM-DDTHH:mm" (Colombo) values
    if (Number.isNaN(due.getTime())) continue;
    const vars = { name: r.customer_name, bike: r.bike, plate: r.unit_plate || "", booking: r.booking_number, return_time: fmtTime(due), return_date: fmtDate(due), late_rate: (Number(r.late_rate_lkr) || RENTAL_RULES.lateChargePer24hLkr).toLocaleString("en-LK") };

    const left = due.getTime() - now;
    // 1b) second reminder: due within the next 3 hours
    if (left > 0 && left <= 3 * H) {
      if (!r.reminder3_sent_at) {
        const claim = await DB.prepare("UPDATE bookings SET reminder3_sent_at=CURRENT_TIMESTAMP, reminder_sent_at=COALESCE(reminder_sent_at,CURRENT_TIMESTAMP) WHERE id=? AND reminder3_sent_at IS NULL").bind(r.id).run();
        if (claim.meta.changes) { await autoSms(DB, "due_reminder_3h", r.customer_phone, vars); reminders++; }
      }
      continue;
    }
    // 1a) first reminder: due in 3–6 hours
    if (left > 3 * H && left <= 6 * H) {
      if (!r.reminder_sent_at) {
        const claim = await DB.prepare("UPDATE bookings SET reminder_sent_at=CURRENT_TIMESTAMP WHERE id=? AND reminder_sent_at IS NULL").bind(r.id).run();
        if (claim.meta.changes) { await autoSms(DB, "due_reminder", r.customer_phone, vars); reminders++; }
      }
      continue;
    }

    // 2) late notice: past due + grace → periods = 1 + full 24h blocks after grace (same rule as billing)
    const graceEnd = due.getTime() + RENTAL_RULES.gracePeriodMinutes * 60000;
    if (now < graceEnd || (r as { late_waived?: number }).late_waived) continue;
    const periods = 1 + Math.floor((now - graceEnd) / (RENTAL_RULES.dailyHours * H));
    const sentCount = Number(r.late_notices_sent || 0);
    if (periods <= sentCount) continue;
    const claim = await DB.prepare("UPDATE bookings SET late_notices_sent=? WHERE id=? AND COALESCE(late_notices_sent,0)=?").bind(periods, r.id, sentCount).run();
    if (!claim.meta.changes) continue; // another run already handled it
    await autoSms(DB, "late_notice", r.customer_phone, { ...vars, days_late: periods, late_charge: (periods * (Number((r as { late_rate_lkr?: number }).late_rate_lkr) || RENTAL_RULES.lateChargePer24hLkr)).toLocaleString("en-LK"), late_rate: (Number((r as { late_rate_lkr?: number }).late_rate_lkr) || RENTAL_RULES.lateChargePer24hLkr).toLocaleString("en-LK") });
    lateNotices++;
  }
  return NextResponse.json({ ok: true, checked: results.length, reminders, lateNotices });
}
