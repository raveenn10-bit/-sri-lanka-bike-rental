import type { Metadata } from "next";
import { MyBookingClient } from "@/components/public/MyBookingClient";

export const metadata: Metadata = {
  title: "My Booking — Check Your Bike Rental",
  description: "Check your Sri Lanka Bike Rentals booking with your booking number and phone number.",
  alternates: { canonical: "/my-booking" },
  robots: { index: false, follow: true },
};
export default async function MyBookingPage({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold text-brand-charcoal">My booking</h1>
      <p className="mt-2 text-sm text-slate-600">Enter your booking number and the phone number you booked with.</p>
      <MyBookingClient initialNo={sp.no || ""} />
    </div>
  );
}
