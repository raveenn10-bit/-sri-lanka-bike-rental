"use client";

import { useState } from "react";
import type { PublicBikeModel, RentalPlan } from "@/types/database";
import { BikeCard } from "./BikeCard";
import type { PlanKms } from "@/lib/planInfo";

export function BikesCatalogClient({
  bikes,
  initialCategory = "all",
  initialPlan = "daily",
  plans,
  helmetRate,
  kms,
}: {
  bikes: PublicBikeModel[];
  initialCategory?: string;
  initialPlan?: RentalPlan;
  plans: RentalPlan[];
  helmetRate: number;
  kms: PlanKms;
}) {
  const [category, setCategory] = useState(initialCategory);
  const [plan, setPlan] = useState<RentalPlan>(initialPlan);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filtered = bikes.filter((b) => {
    if (category !== "all" && b.category !== category) return false;
    if (onlyAvailable && b.available_quantity <= 0) return false;
    return true;
  });

  return (
    <div>
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-brand-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "All Models" },
            { id: "scooter", label: "Scooters" },
            { id: "motorcycle", label: "Motorcycles" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                category === tab.id
                  ? "bg-brand-charcoal text-white"
                  : "bg-white text-slate-600 hover:text-brand-charcoal"
              }`}
            >
              {tab.label}
            </button>
          ))}

          <label className="ml-2 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded accent-brand-red"
            />
            Available Only
          </label>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {plans.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlan(p)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase transition ${
                plan === p ? "bg-brand-red text-white" : "text-slate-600"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((bike) => (
          <BikeCard key={bike.id} bike={bike} selectedPlan={plan} plans={plans} helmetRate={helmetRate} kms={kms} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No bikes match your current filter. Try clearing &ldquo;Available Only&rdquo; or switching categories.
        </div>
      )}
    </div>
  );
}
