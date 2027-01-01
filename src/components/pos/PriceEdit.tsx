"use client";
import { formatLKR } from "@/lib/utils";

/** Agreed price for this customer. Blank = website price. `rate` is per day/week/month, `total` is the whole rental; only one is filled. */
export type Price = { rate: string; total: string };
export const NO_PRICE: Price = { rate: "", total: "" };
/** Agreed rental amount to save ("" = website price). */
export const agreedTotal = (v: Price, units: number) => (v.rate !== "" ? (Number(v.rate) ? String(Number(v.rate) * units) : "") : Number(v.total) ? v.total : "");
/** A typed total belongs to the old number of days, so it is dropped when the days change; a per-day price stays. */
export const onUnitsChange = (v: Price): Price => ({ ...v, total: "" });

export function PriceEdit({ plan, base, units, value, onChange }: { plan: string; base: number; units: number; value: Price; onChange: (v: Price) => void }) {
  const per = plan === "weekly" ? "week" : plan === "monthly" ? "month" : "day";
  const agreed = Number(agreedTotal(value, units)) || 0;
  const inp = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base";
  const num = (s: string) => s.replace(/\D/g, "");
  return (
    <div className="rounded-xl border-2 border-blue-200 bg-blue-50 p-3">
      <p className="text-xs font-extrabold text-blue-900">✏️ Price for this customer</p>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <label className="text-xs font-bold text-slate-600">Price per {per} (Rs)<input inputMode="numeric" className={inp} placeholder={String(base)} value={value.rate !== "" ? value.rate : agreed ? String(Math.round(agreed / units)) : ""} onChange={(e) => onChange({ rate: num(e.target.value), total: "" })} /></label>
        <label className="text-xs font-bold text-slate-600">Rental total (Rs)<input inputMode="numeric" className={inp} placeholder={String(base * units)} value={value.rate !== "" ? (agreed ? String(agreed) : "") : value.total} onChange={(e) => onChange({ rate: "", total: num(e.target.value) })} /></label>
      </div>
      <p className="mt-1 text-[11px] text-slate-600">{agreed ? <>Normal price {formatLKR(base * units)} · <button type="button" onClick={() => onChange(NO_PRICE)} className="font-bold text-brand-red underline">Use normal price</button></> : "Leave blank to use the normal price."}</p>
    </div>
  );
}
