import Image from "next/image";
import Link from "next/link";
import { Shield, Fuel, Gauge } from "lucide-react";
import type { PublicBikeModel, RentalPlan } from "@/types/database";
import { formatLKR } from "@/lib/utils";
import { Usd } from "./Usd";

interface BikeCardProps {
  dailyOff?: boolean;
  bike: PublicBikeModel;
  selectedPlan?: RentalPlan;
}

export function BikeCard({ bike, selectedPlan = "daily", dailyOff = false }: BikeCardProps) {
  const isAvailable = bike.available_quantity > 0;
  const activePrice =
    selectedPlan === "weekly"
      ? bike.weekly_rate_lkr
      : selectedPlan === "monthly"
      ? bike.monthly_rate_lkr
      : bike.daily_rate_lkr;

  const planSuffix = selectedPlan === "weekly" ? "/ week" : selectedPlan === "monthly" ? "/ month" : "/ day";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-50">
        {(bike as { discount_pct?: number }).discount_pct ? <span className="absolute left-3 top-3 z-10 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-extrabold text-black">-{(bike as { discount_pct?: number }).discount_pct}% OFF</span> : null}
        <Image
          src={bike.image_url}
          alt={`${bike.name} studio rental photo`}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-full bg-brand-charcoal/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur">
            {bike.category}
          </span>
        </div>
        <div className="absolute right-3 top-3">
          {isAvailable ? (
            <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              {bike.available_quantity} Available
            </span>
          ) : (
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              Currently Unavailable
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold text-brand-charcoal">{bike.name}</h3>
            <p className="text-xs font-medium text-slate-500">
              {bike.engine_cc}cc &bull; {bike.transmission}
            </p>
          </div>
          <div className="text-right">
            <span className="block text-lg font-extrabold text-brand-red">{formatLKR(activePrice)}</span>
            <Usd lkr={activePrice} className="block" />
            <span className="text-[11px] font-medium text-slate-500">{planSuffix}</span>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-sm text-slate-600">{bike.description}</p>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-brand-surface p-2.5 text-center text-xs">
          <div>
            <span className="block text-[10px] font-semibold uppercase text-slate-400">Daily</span>
            {dailyOff ? <span className="font-bold text-slate-400">Paused</span> : <>
              <span className="font-bold text-brand-charcoal">{formatLKR(bike.daily_rate_lkr)}</span>
              <Usd lkr={bike.daily_rate_lkr} className="block" />
            </>}
          </div>
          <div className="border-x border-slate-200">
            <span className="block text-[10px] font-semibold uppercase text-slate-400">Weekly</span>
            <span className="font-bold text-brand-charcoal">{formatLKR(bike.weekly_rate_lkr)}</span>
            <Usd lkr={bike.weekly_rate_lkr} className="block" />
          </div>
          <div>
            <span className="block text-[10px] font-semibold uppercase text-slate-400">Monthly</span>
            <span className="font-bold text-brand-charcoal">{formatLKR(bike.monthly_rate_lkr)}</span>
            <Usd lkr={bike.monthly_rate_lkr} className="block" />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Shield className="h-3.5 w-3.5 text-brand-red" /> 1 Free Helmet
          </span>
          <span className="inline-flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5 text-slate-400" /> Deposit from {formatLKR(10000)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Fuel className="h-3.5 w-3.5 text-slate-400" /> {bike.fuel_type}
          </span>
        </div>

        <div className="mt-5 flex gap-2 pt-1">
          <Link
            href={`/bikes/${bike.slug}`}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-center text-sm font-semibold text-brand-charcoal transition hover:border-brand-charcoal"
          >
            Details
          </Link>
          {isAvailable ? (
            <Link
              href={`/booking?model=${bike.slug}&plan=${selectedPlan}`}
              className="flex-1 rounded-xl bg-brand-red py-2.5 text-center text-sm font-semibold text-white transition hover:bg-brand-deep"
            >
              Book Now
            </Link>
          ) : (
            <span className="flex-1 cursor-not-allowed rounded-xl bg-slate-200 py-2.5 text-center text-sm font-semibold text-slate-500">
              Unavailable
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
