import { NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validations/booking";
import { calculateRentalQuote } from "@/lib/pricing";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { cfEnv, uid } from "@/lib/cf";

// Form sends datetime-local values (no timezone) in Sri Lanka time — pin them to +05:30.
const slTime = (v: string) => new Date(/[zZ]|[+-]\d{2}:\d{2}$/.test(v) ? v : `${v.length === 16 ? v + ":00" : v}+05:30`).toISOString();

export async function POST(request: Request) {
  const parsed = bookingRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.errors[0]?.message || "Invalid booking details" }, { status: 400 });
  const input = parsed.data;
  const bike = (await getPublicCatalogue()).find((b) => b.id === input.model_id);
  if (!bike || bike.available_quantity <= 0) return NextResponse.json({ error: "Selected bike is currently unavailable" }, { status: 409 });
  const quote = calculateRentalQuote(bike, input.rental_plan, input.pickup_at, input.return_at); // server-side pricing
  const booking_number = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${uid().slice(0, 5).toUpperCase()}`;
  const { DB } = await cfEnv();
  if (DB) {
    try {
      await DB.prepare(`INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,customer_email,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,notes,idempotency_key)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(uid(), booking_number, bike.id, input.customer_name, input.customer_phone, input.customer_email || null, input.rental_plan,
        slTime(input.pickup_at), slTime(input.return_at), quote.estimatedRentalLkr, quote.securityDepositLkr,
        input.additional_requirements || "", request.headers.get("idempotency-key")).run();
    } catch { return NextResponse.json({ error: "Duplicate booking request" }, { status: 409 }); }
  }
  return NextResponse.json({ booking: { booking_number, bike_name: bike.name, status: "pending", requires_approval: true,
    estimated_rental_lkr: quote.estimatedRentalLkr, security_deposit_lkr: quote.securityDepositLkr, total_estimated_lkr: quote.totalEstimatedLkr }, mode: DB ? "live" : "preview" }, { status: 201 });
}
