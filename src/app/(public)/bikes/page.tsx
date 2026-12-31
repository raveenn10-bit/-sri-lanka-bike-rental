import type { Metadata } from "next";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { getPlanSettings } from "@/lib/plans";
import { BikesCatalogClient } from "@/components/public/BikesCatalogClient";
import type { RentalPlan } from "@/types/database";

export const metadata: Metadata = {
  title: "Scooter & Motorcycle Rental Prices in Sri Lanka (LKR)",
  alternates: { canonical: "/bikes" },
  description:
    "Browse Honda Dio BS3, Honda Dio BS4, Honda Dio DX, TVS Wego, TVS Ntorq, Bajaj Pulsar 150, Yamaha FZ V2, and Bajaj CT100 with live availability and LKR rates.",
};

export const revalidate = 30;

export default async function BikesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; plan?: string }>;
}) {
  const sp = await searchParams;
  const bikes = await getPublicCatalogue();
  const { plans, helmetRate, kms } = await getPlanSettings();
  const initialPlan: RentalPlan = plans.find((p) => p === sp.plan) ?? plans[0] ?? "daily";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
          Official Fleet Catalogue
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal sm:text-4xl">
          Scooters &amp; Motorcycles for Rent
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Live availability synchronized with our Pannipitiya rental desk. One free helmet is
          included with every rental.
        </p>
      </div>

      <BikesCatalogClient
        bikes={bikes}
        initialCategory={sp.category || "all"}
        initialPlan={initialPlan}
        plans={plans}
        helmetRate={helmetRate}
        kms={kms}
      />
    </div>
  );
}
