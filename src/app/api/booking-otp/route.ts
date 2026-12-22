import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { sendOtp, verifyOtp } from "@/lib/otp";

// Public phone verification for website bookings. sendOtp limits each number to 3 codes / 10 min;
// a site-wide hourly cap protects the SMS balance from abuse.
const HOURLY_CAP = 40;
export async function POST(req: Request) {
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Booking is unavailable right now" }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as Record<string, string>;
  try {
    if (b.action === "send") {
      const n = (await DB.prepare("SELECT COUNT(*) n FROM otp_codes WHERE purpose='web_booking' AND created_at > datetime('now','-1 hour')").all<{ n: number }>()).results[0]?.n ?? 0;
      if (n >= HOURLY_CAP) return NextResponse.json({ error: "Too many verification requests right now. Please call 077 457 8474 to book." }, { status: 429 });
      const r = await sendOtp(DB, b.phone, "web_booking");
      if (r.status === "invalid_number") return NextResponse.json({ error: "Enter a valid Sri Lankan mobile number (07X XXX XXXX)" }, { status: 400 });
      if (r.status !== "sent") return NextResponse.json({ ok: true, id: r.id, sms: r.status, warn: "We could not send the SMS. Please check the number or send your booking as a request." });
      return NextResponse.json({ ok: true, id: r.id });
    }
    if (b.action === "verify") { await verifyOtp(DB, b.id, b.code); return NextResponse.json({ ok: true }); }
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
