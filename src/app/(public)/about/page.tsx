import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, MapPin, Clock } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/constants/business";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About Us",
  description: `Learn about ${BUSINESS_INFO.name} in Arawwala, Pannipitiya, Sri Lanka.`,
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-5">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
            About {BUSINESS_INFO.name}
          </span>
          <h1 className="text-3xl font-extrabold text-brand-charcoal sm:text-4xl">
            Flexible Two-Wheel Mobility Across Sri Lanka
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Based in Arawwala, Pannipitiya, {BUSINESS_INFO.name} provides well-maintained automatic
            scooters and manual motorcycles for local Sri Lankan commuters and international
            tourists. Every rental includes transparent LKR pricing, a refundable security deposit,
            and one complimentary helmet.
          </p>
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-brand-surface p-5 text-sm">
            <p className="flex items-center gap-2 font-semibold text-brand-charcoal">
              <MapPin className="h-4 w-4 text-brand-red" />
              {BUSINESS_INFO.address}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <Clock className="h-4 w-4 text-brand-red" />
              Open Daily: {BUSINESS_INFO.openingHours}
            </p>
            <p className="flex items-center gap-2 text-slate-600">
              <ShieldCheck className="h-4 w-4 text-brand-red" />
              One Free Helmet Included with Every Rental
            </p>
          </div>
          <Link
            href="/bikes"
            className="inline-flex rounded-xl bg-brand-red px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-deep"
          >
            Explore Our Fleet
          </Link>
        </div>

        <div className="space-y-2">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200">
            <Image
              src="/images/company/showroom-fleet-showcase.webp"
              alt="Illustrative placeholder showroom fleet"
              fill
              className="object-cover"
            />
          </div>
          <p className="text-xs text-slate-400">
            Illustrative placeholder visual — official company photographs can be uploaded via the
            Admin Website Management panel.
          </p>
        </div>
      </div>
    </div>
  );
}
