import { getPlanSettings } from "@/lib/plans";
import { kmLabel } from "@/lib/planInfo";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd, howToRentJsonLd } from "@/lib/seo";
import { FileCheck2, ShieldCheck, Gauge, Fuel } from "lucide-react";

export const metadata: Metadata = {
  alternates: { canonical: "/how-to-rent" },
  title: "How to Rent a Scooter or Motorbike in Sri Lanka — Documents & Deposit",
  description: "What you need to rent a bike in Sri Lanka: locals need NIC, licence, guarantor NIC and utility bill (LKR 10,000 deposit); foreigners need passport and licence only (LKR 30,000 deposit). Mileage, late fee, helmets and airport pickup.",
};

export const revalidate = 30;

export default async function HowToRentPage() {
  const { plans, kms, helmetRate } = await getPlanSettings();
  const hours = { daily: "24 consecutive hours", weekly: "7 × 24 hours", monthly: "30 × 24 hours" };
  const limited = plans.some((p) => kms[p] > 0);
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Rental Guide</span>
      <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal">How to Rent a Scooter or Motorbike in Sri Lanka</h1>
      <p className="mt-3 max-w-3xl text-slate-600"><b>Quick answer:</b> Sri Lankans bring their NIC, driving licence, a guarantor's NIC and a utility bill or paysheet, and pay a LKR 10,000 deposit. Foreign tourists bring only a passport and a valid driving licence and pay a LKR 30,000 (or USD equivalent) deposit. Prices are the same for everyone and start from LKR 2,500 per day with a free helmet.</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <FileCheck2 className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Required Customer Documents</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; Sri Lankans: NIC copy, valid driving licence copy, guarantor NIC copy, utility bill or paysheet (minimum 3)</li>
            <li>&bull; Sri Lankans: security deposit LKR 10,000</li>
            <li>&bull; Foreigners: passport + valid driving licence only</li>
            <li>&bull; Foreigners: security deposit LKR 30,000 or USD equivalent</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <ShieldCheck className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Guarantor &amp; Verification</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; Sri Lankan customers need a guarantor (NIC copy)</li>
            <li>&bull; Customer and guarantor verify by SMS OTP at first registration</li>
            <li>&bull; One photo of the customer with the guarantor is taken</li>
            <li>&bull; Foreign customers do not need a guarantor</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <Gauge className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Duration &amp; Mileage Allowance</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {plans.map((p) => <li key={p}>&bull; {p[0].toUpperCase() + p.slice(1)} ({hours[p]}): {kmLabel(kms[p])} included</li>)}
            {limited && <li>&bull; Mileage over the plan limit: Rs. 25 per km</li>}
            <li>&bull; Late returns: 1-hour grace period, then the late fee agreed at pickup per 24h{limited ? " (+100 km on limited plans)" : ""}</li>
            <li>&bull; SMS reminders 6 hours and 3 hours before your return time</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <Fuel className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Fuel &amp; Free Helmet</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; One safety-checked helmet is provided free with every rental</li>
            <li>&bull; Extra helmet: Rs. {helmetRate.toLocaleString("en-LK")} per day</li>
            <li>&bull; Return with the same fuel level as recorded at handover</li>
            <li>&bull; Missing helmets: LKR 4,300 each</li>
            <li>&bull; Return the bike after a Wash &amp; wax / Oil spray, or LKR 1,000 is charged</li>
            <li>&bull; Pickup / drop-off at Katunayake (airport) or Dikwella: LKR 5,000 each</li>
          </ul>
        </div>
      </div>

      <div className="mt-8">
        <Link href="/booking" className="rounded-full bg-brand-red px-6 py-3 text-sm font-bold text-white hover:bg-brand-deep">
          Submit Booking Request
        </Link>
      </div>
      <JsonLd data={howToRentJsonLd()} />
      <JsonLd data={breadcrumbJsonLd("How to Rent", "/how-to-rent")} />
    </div>
  );
}
