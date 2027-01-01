import { ensureRateColumns, stampRates } from "@/lib/rates";
import { toIsoSL } from "@/lib/time";
import { NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validations/booking";
import { calculateRentalQuote } from "@/lib/pricing";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { ensurePlanKmColumn, getPlanSettings, stampPlanKm } from "@/lib/plans";
import { cfEnv, uid } from "@/lib/cf";
import { checkAvailability, getFx, locationCharge } from "@/lib/rental";
import { sendSms, render, toIntl } from "@/lib/sms";


export async function POST(request: Request) {
  const parsed = bookingRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid booking details" }, { status: 400 });
  const input = parsed.data;
  const planSet = await getPlanSettings();
  if (!planSet.plans.includes(input.rental_plan)) return NextResponse.json({ error: "This rental plan is not available. Please choose another plan." }, { status: 409 });
  const bike = (await getPublicCatalogue()).find((b) => b.id === input.model_id);
  // Availability is checked for the requested dates below (bookings + active rentals), not for today.
  if (!bike) return NextResponse.json({ error: "Selected bike is not available" }, { status: 409 });
  const quote = calculateRentalQuote(bike, input.rental_plan, input.pickup_at, input.return_at); // server-side pricing
  const booking_number = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${uid().slice(0, 5).toUpperCase()}`;
  const { DB } = await cfEnv();
  let loc = { pickup: null as string | null, dropoff: null as string | null, charge: 0 };
  let status: "pending" | "approved" = "pending"; let smsStatus = "";
  if (DB) {
    const phone = String(input.customer_phone).replace(/\D/g, "");
    const banned = (await DB.prepare("SELECT 1 FROM customers WHERE is_banned=1 AND (replace(replace(phone,' ',''),'-','')=? OR phone=?) LIMIT 1").bind(phone, input.customer_phone).all()).results[0];
    if (banned) return NextResponse.json({ error: "We are unable to accept a booking for this customer. Please contact us on 077 457 8474." }, { status: 403 });
    const avail = await checkAvailability(DB, bike.id, toIsoSL(input.pickup_at), toIsoSL(input.return_at));
    if (avail) return NextResponse.json({ error: avail }, { status: 409 });
    const inp = input as Record<string, string>;
    loc = await locationCharge(DB, inp.pickup_location, inp.dropoff_location);
    // "Other" = customer's hotel / address; the team confirms availability and charge.
    if (inp.pickup_location === "other") loc.pickup = `Other: ${String(inp.pickup_address || "address to confirm").slice(0, 150)}`;
    if (inp.dropoff_location === "other") loc.dropoff = `Other: ${String(inp.dropoff_address || "address to confirm").slice(0, 150)}`;
    const foreign = inp.customer_type === "foreign";
    // Phone verified by OTP → a real, confirmed booking that reserves the bike. Without OTP it stays a request for staff.
    if (inp.otp_id) {
      // Always a real verified code for this phone (independent of the POS OTP setting), used once.
      const v = (await DB.prepare("SELECT phone FROM otp_codes WHERE id=? AND purpose='web_booking' AND verified=1 AND used=0 AND created_at > datetime('now','-30 minutes')").bind(inp.otp_id).all<{ phone: string }>()).results[0];
      if (!v || v.phone !== toIntl(input.customer_phone)) return NextResponse.json({ error: "Phone not verified — please request a new code" }, { status: 400 });
      const u = await DB.prepare("UPDATE otp_codes SET used=1 WHERE id=? AND used=0").bind(inp.otp_id).run();
      if (!u.meta.changes) return NextResponse.json({ error: "This code was already used" }, { status: 400 });
      status = "approved";
    }
    const fx = await getFx(DB).catch(() => null);
    const bookingId = uid();
    await ensurePlanKmColumn(DB); await ensureRateColumns(DB);
    try {
      await DB.batch([DB.prepare(`INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,customer_email,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,notes,idempotency_key,pickup_location,dropoff_location,location_charge_lkr,usd_rate,customer_type,status)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(bookingId, booking_number, bike.id, input.customer_name, input.customer_phone, input.customer_email || null, input.rental_plan,
        toIsoSL(input.pickup_at), toIsoSL(input.return_at), quote.estimatedRentalLkr + loc.charge, foreign ? 30000 : quote.securityDepositLkr,
        [input.additional_requirements, loc.pickup?.startsWith("Other") ? `Pickup: ${loc.pickup}` : "", loc.dropoff?.startsWith("Other") ? `Drop-off: ${loc.dropoff}` : ""].filter(Boolean).join(" | "),
        request.headers.get("idempotency-key"), loc.pickup, loc.dropoff, loc.charge, fx?.rate ?? null, foreign ? "foreign" : "local", status), stampPlanKm(DB, bookingId, planSet.kms[input.rental_plan]), stampRates(DB, bookingId)]);
    } catch { return NextResponse.json({ error: "Duplicate booking request" }, { status: 409 }); }
    if (status === "approved") {
      // If someone else took the last bike at the same moment, keep this one as a request instead of overbooking.
      const s2 = toIsoSL(input.pickup_at), e2 = toIsoSL(input.return_at);
      const cnt = (await DB.prepare("SELECT COUNT(*) n FROM bookings WHERE model_id=? AND status IN ('approved','active') AND pickup_at < ? AND return_at > ?").bind(bike.id, e2, s2).all<{ n: number }>()).results[0]?.n ?? 0;
      const total = (await DB.prepare("SELECT available_quantity FROM bike_models WHERE id=?").bind(bike.id).all<{ available_quantity: number }>()).results[0]?.available_quantity ?? 0;
      if (cnt > total) { await DB.prepare("UPDATE bookings SET status='pending' WHERE id=?").bind(bookingId).run(); status = "pending"; }
      else {
        const t = (await DB.prepare("SELECT body FROM sms_templates WHERE id='booking_confirmed'").all<{ body: string }>()).results[0]?.body;
        const f = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
        if (t) smsStatus = await sendSms(DB, input.customer_phone, render(t, { name: input.customer_name, booking: booking_number, bike: bike.name, pickup_date: f(s2), return_date: f(e2), pickup_location: loc.pickup || "our Pannipitiya office" }), "booking_confirmed").catch(() => "failed");
        await DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES ('website','web_booking_confirmed','bookings',?,?)").bind(bookingId, JSON.stringify({ booking_number })).run();
      }
    }
  }
  return NextResponse.json({ booking: { booking_number, bike_name: bike.name, status, requires_approval: status === "pending", sms: smsStatus,
    estimated_rental_lkr: quote.estimatedRentalLkr + loc.charge, location_charge_lkr: loc.charge, security_deposit_lkr: quote.securityDepositLkr, total_estimated_lkr: quote.totalEstimatedLkr + loc.charge }, mode: DB ? "live" : "preview" }, { status: 201 });
}
