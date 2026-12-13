import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd, howToRentJsonLd } from "@/lib/seo";
import { FileCheck2, ShieldCheck, Gauge, Fuel } from "lucide-react";

export const metadata: Metadata = {
  alternates: { canonical: "/how-to-rent" },
  title: "How to Rent",
  description: "Required documents, guarantor rules, mileage allowance, fuel policy, and rental steps at Sri Lanka Bike Rentals.",
};

export default function HowToRentPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Rental Guide</span>
      <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal">How to Rent a Motorcycle</h1>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <FileCheck2 className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Required Customer Documents</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; Copy of National Identity Card (NIC)</li>
            <li>&bull; Copy of Valid Driving Licence</li>
            <li>&bull; Recent Water or Electricity Bill</li>
            <li>&bull; International visitors: Valid Passport &amp; recognised driving authorisation</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <ShieldCheck className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Compulsory Guarantor</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; A guarantor is compulsory for every rental</li>
            <li>&bull; Original NIC must be presented for verification</li>
            <li>&bull; Full name, NIC number, address &amp; contact number recorded</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <Gauge className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Duration &amp; Mileage Allowance</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; Daily (24 consecutive hours): 100 km included</li>
            <li>&bull; Weekly (7 &times; 24 hours): 700 km included</li>
            <li>&bull; Monthly (30 &times; 24 hours): 3,000 km included</li>
            <li>&bull; Additional mileage: Rs. 25 per km</li>
            <li>&bull; Late returns: 1-hour grace period, then Rs. 3,000 per 24h (+100 km)</li>
          </ul>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <Fuel className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 text-lg font-extrabold">Fuel &amp; Free Helmet</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li>&bull; One safety-checked helmet is provided free with every rental</li>
            <li>&bull; Return with the same fuel level as recorded at handover</li>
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
