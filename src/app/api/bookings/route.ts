import { toIsoSL } from "@/lib/time";
import { NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validations/booking";
import { calculateRentalQuote } from "@/lib/pricing";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { cfEnv, uid } from "@/lib/cf";
import { checkAvailability, getFx, locationCharge } from "@/lib/rental";


export async function POST(request: Request) {
  const parsed = bookingRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid booking details" }, { status: 400 });
  const input = parsed.data;
  const bike = (await getPublicCatalogue()).find((b) => b.id === input.model_id);
  // Availability is checked for the requested dates below (bookings + active rentals), not for today.
  if (!bike) return NextResponse.json({ error: "Selected bike is not available" }, { status: 409 });
  const quote = calculateRentalQuote(bike, input.rental_plan, input.pickup_at, input.return_at); // server-side pricing
  const booking_number = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${uid().slice(0, 5).toUpperCase()}`;
  const { DB } = await cfEnv();
  let loc = { pickup: null as string | null, dropoff: null as string | null, charge: 0 };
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
    const fx = await getFx(DB).catch(() => null);
    try {
      await DB.prepare(`INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,customer_email,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,notes,idempotency_key,pickup_location,dropoff_location,location_charge_lkr,usd_rate,customer_type)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(uid(), booking_number, bike.id, input.customer_name, input.customer_phone, input.customer_email || null, input.rental_plan,
        toIsoSL(input.pickup_at), toIsoSL(input.return_at), quote.estimatedRentalLkr + loc.charge, foreign ? 30000 : quote.securityDepositLkr,
        [input.additional_requirements, loc.pickup?.startsWith("Other") ? `Pickup: ${loc.pickup}` : "", loc.dropoff?.startsWith("Other") ? `Drop-off: ${loc.dropoff}` : ""].filter(Boolean).join(" | "),
        request.headers.get("idempotency-key"), loc.pickup, loc.dropoff, loc.charge, fx?.rate ?? null, foreign ? "foreign" : "local").run();
    } catch { return NextResponse.json({ error: "Duplicate booking request" }, { status: 409 }); }
  }
  return NextResponse.json({ booking: { booking_number, bike_name: bike.name, status: "pending", requires_approval: true,
    estimated_rental_lkr: quote.estimatedRentalLkr + loc.charge, location_charge_lkr: loc.charge, security_deposit_lkr: quote.securityDepositLkr, total_estimated_lkr: quote.totalEstimatedLkr + loc.charge }, mode: DB ? "live" : "preview" }, { status: 201 });
}
