import type { Metadata } from "next";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { cfEnv } from "@/lib/cf";
import { getLocations } from "@/lib/rental";
import { getPlanSettings } from "@/lib/plans";
import { BookingFormClient } from "@/components/public/BookingFormClient";
import type { RentalPlan } from "@/types/database";

export const metadata: Metadata = {
  alternates: { canonical: "/booking" },
  title: "Online Bike Rental Booking",
  description:
    "Request a scooter or motorcycle rental online in Sri Lanka. Instant LKR cost & refundable deposit estimate with one free helmet included.",
};

export const revalidate = 30;

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ model?: string; plan?: string }>;
}) {
  const sp = await searchParams;
  const bikes = await getPublicCatalogue();
  const { DB } = await cfEnv().catch(() => ({ DB: undefined }));
  const locations = DB ? await getLocations(DB) : [];
  const { plans, helmetRate, kms } = await getPlanSettings();
  const initialPlan: RentalPlan = plans.find((p) => p === sp.plan) ?? plans[0] ?? "daily";

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
          Online Reservation Request
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal sm:text-4xl">
          Book Your Ride
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Select your preferred bike model and dates to see an instant LKR estimate. Requests are
          reviewed by our Pannipitiya team for final confirmation.
        </p>
      </div>

      <BookingFormClient bikes={bikes} initialSlug={sp.model} initialPlan={initialPlan} initialLocations={locations} plans={plans} helmetRate={helmetRate} kms={kms} />
    </div>
  );
}
