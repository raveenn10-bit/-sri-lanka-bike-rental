import { NextResponse } from "next/server";
import { bookingRequestSchema } from "@/lib/validations/booking";
import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import { calculateRentalQuote } from "@/lib/pricing";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = bookingRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid booking details" },
        { status: 400 }
      );
    }

    const input = parsed.data;

    if (!isServerSupabaseConfigured()) {
      const bike = APPROVED_BIKE_CATALOGUE.find((b) => b.id === input.model_id);
      if (!bike || bike.available_quantity <= 0) {
        return NextResponse.json({ error: "Selected bike is currently unavailable" }, { status: 409 });
      }
      const quote = calculateRentalQuote(bike, input.rental_plan, input.pickup_at, input.return_at);
      const bookingNumber = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random()
        .toString(36)
        .substring(2, 7)
        .toUpperCase()}`;

      return NextResponse.json({
        booking: {
          booking_number: bookingNumber,
          bike_name: bike.name,
          status: "pending",
          requires_approval: true,
          estimated_rental_lkr: quote.estimatedRentalLkr,
          security_deposit_lkr: quote.securityDepositLkr,
          total_estimated_lkr: quote.totalEstimatedLkr,
        },
        mode: "preview",
      });
    }

    const supabase = await createServerSupabaseClient();
    const { data: bike, error: bikeErr } = await supabase
      .from("public_bike_catalogue")
      .select("*")
      .eq("id", input.model_id)
      .single();

    if (bikeErr || !bike) {
      return NextResponse.json({ error: "Selected bike model not found" }, { status: 404 });
    }

    const quote = calculateRentalQuote(bike, input.rental_plan, input.pickup_at, input.return_at);

    const { data: booking, error: rpcError } = await supabase.rpc("create_public_booking", {
      p_model_id: input.model_id,
      p_customer_name: input.customer_name,
      p_customer_phone: input.customer_phone,
      p_customer_email: input.customer_email || null,
      p_rental_plan: input.rental_plan,
      p_pickup_at: new Date(input.pickup_at).toISOString(),
      p_return_at: new Date(input.return_at).toISOString(),
      p_estimated_rental_lkr: quote.estimatedRentalLkr,
      p_security_deposit_lkr: quote.securityDepositLkr,
      p_additional_requirements: input.additional_requirements || "",
    });

    if (rpcError) {
      return NextResponse.json({ error: rpcError.message }, { status: 409 });
    }

    return NextResponse.json({ booking, bike_name: bike.name, mode: "live" }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit booking" },
      { status: 500 }
    );
  }
}
