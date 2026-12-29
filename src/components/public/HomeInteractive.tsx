"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ChevronDown } from "lucide-react";
import type { PublicBikeModel, RentalPlan } from "@/types/database";
import { BikeCard } from "./BikeCard";
import { FAQS } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";
import { RENTAL_POLICY } from "@/lib/constants/business";
import Link from "next/link";

export function AvailabilitySearchBar({ dailyOff = false }: { dailyOff?: boolean }) {
  const router = useRouter();
  const [category, setCategory] = useState("all");
  const [plan, setPlan] = useState<RentalPlan>(dailyOff ? "weekly" : "daily");
  const [pickup, setPickup] = useState("");
  const [ret, setRet] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    params.set("plan", plan);
    if (pickup) params.set("pickup", pickup);
    if (ret) params.set("return", ret);
    router.push(`/bikes?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSearch}
      className="mx-auto -mt-10 relative z-20 grid max-w-5xl gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
    >
      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Bike Type
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3 py-2.5 text-sm font-semibold text-brand-charcoal"
        >
          <option value="all">All Scooters &amp; Bikes</option>
          <option value="scooter">Scooters (110cc–125cc)</option>
          <option value="motorcycle">Motorcycles (100cc–150cc)</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Rental Plan
        </label>
        <select
          value={plan}
          onChange={(e) => setPlan(e.target.value as RentalPlan)}
          className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3 py-2.5 text-sm font-semibold text-brand-charcoal"
        >
          {!dailyOff && <option value="daily">Daily Plan</option>}
          <option value="weekly">Weekly Plan</option>
          <option value="monthly">Monthly Plan</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Pickup Date
        </label>
        <input
          type="date"
          value={pickup}
          onChange={(e) => setPickup(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3 py-2.5 text-sm text-brand-charcoal"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Return Date
        </label>
        <input
          type="date"
          value={ret}
          onChange={(e) => setRet(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3 py-2.5 text-sm text-brand-charcoal"
        />
      </div>

      <button
        type="submit"
        className="flex h-[42px] items-center justify-center gap-2 rounded-xl bg-brand-red px-5 text-sm font-bold text-white transition hover:bg-brand-deep"
      >
        <Search className="h-4 w-4" />
        Find Bikes
      </button>
    </form>
  );
}

export function FeaturedFleetSection({ bikes, dailyOff = false }: { bikes: PublicBikeModel[]; dailyOff?: boolean }) {
  const [plan, setPlan] = useState<RentalPlan>(dailyOff ? "weekly" : "daily");
  const featured = bikes.filter((b) => b.is_featured).slice(0, 6);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
            Live Fleet Availability
          </span>
          <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-brand-charcoal">
            Featured Scooters &amp; Motorcycles
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Compare Daily, Weekly, and Monthly rates in LKR. Every rental includes one free safety-checked helmet.
          </p>
        </div>

        {/* Daily / Weekly / Monthly Selector */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-brand-surface p-1">
          {(["daily", "weekly", "monthly"] as RentalPlan[]).filter((p) => !(dailyOff && p === "daily")).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlan(p)}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
                plan === p
                  ? "bg-brand-red text-white shadow-sm"
                  : "text-slate-600 hover:text-brand-charcoal"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((bike) => (
          <BikeCard key={bike.id} bike={bike} selectedPlan={plan} dailyOff={dailyOff} />
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link
          href="/bikes"
          className="inline-flex items-center gap-2 rounded-xl border-2 border-brand-charcoal px-6 py-3 text-sm font-bold text-brand-charcoal transition hover:bg-brand-charcoal hover:text-white"
        >
          View All 8 Approved Models
        </Link>
      </div>
    </section>
  );
}

export function PricingComparisonTable({ bikes, dailyOff = false }: { bikes: PublicBikeModel[]; dailyOff?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-brand-charcoal text-xs uppercase tracking-wider text-white">
          <tr>
            <th className="px-5 py-4">Bike Model</th>
            <th className="px-5 py-4 text-right">Daily</th>
            <th className="px-5 py-4 text-right">Weekly</th>
            <th className="px-5 py-4 text-right">Monthly</th>
            <th className="px-5 py-4 text-right">Refundable Deposit</th>
            <th className="px-5 py-4 text-center">Availability</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {bikes.map((b) => (
            <tr key={b.id} className="hover:bg-brand-surface">
              <td className="px-5 py-3.5 font-bold text-brand-charcoal">
                <Link href={`/bikes/${b.slug}`} className="hover:text-brand-red">
                  {b.name}
                </Link>
              </td>
              <td className="px-5 py-3.5 text-right font-semibold">{dailyOff ? "Paused" : formatLKR(b.daily_rate_lkr)}</td>
              <td className="px-5 py-3.5 text-right font-semibold">{formatLKR(b.weekly_rate_lkr)}</td>
              <td className="px-5 py-3.5 text-right font-semibold">{formatLKR(b.monthly_rate_lkr)}</td>
              <td className="px-5 py-3.5 text-right text-xs text-slate-600">{formatLKR(RENTAL_POLICY.depositLocalLkr)} local<br />{formatLKR(RENTAL_POLICY.depositForeignLkr)} foreign</td>
              <td className="px-5 py-3.5 text-center">
                {b.available_quantity > 0 ? (
                  <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    {b.available_quantity} Available
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                    Currently Unavailable
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="space-y-3">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="rounded-xl border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-brand-charcoal"
            >
              <span className="faq-q">{item.q}</span>
              <ChevronDown className={`h-4 w-4 text-slate-500 transition ${isOpen ? "rotate-180 text-brand-red" : ""}`} />
            </button>
            {/* Always in the HTML so search engines and AI crawlers can read every answer */}
            <div hidden={!isOpen} className="faq-a border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600">
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
