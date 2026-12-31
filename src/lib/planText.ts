import { ALL_PLANS, kmLabel, type PlanKms } from "@/lib/planInfo";
import type { RentalPlan } from "@/types/database";

export type PlanTextInfo = { plans: RentalPlan[]; kms: PlanKms };

/**
 * Website text that follows the Admin plan switches and km settings:
 *  {plans} / {Plans}      -> "daily, weekly and monthly" / only the plans that are on
 *  {km:weekly}            -> "700 km" or "unlimited km"
 *  [weekly|text]          -> text only while that plan is on. Also: long = weekly or monthly on, limit = a shown plan has a km limit
 */
export function planText(t: string, { plans, kms }: PlanTextInfo): string {
  if (!/[{[]/.test(t)) return t;
  const on = (k: string) => (k === "long" ? plans.some((p) => p !== "daily") : k === "limit" ? plans.some((p) => kms[p] > 0) : plans.includes(k as RentalPlan));
  const names = ALL_PLANS.filter((p) => plans.includes(p));
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] ?? "flexible";
  return t
    .replace(/\[(daily|weekly|monthly|long|limit)\|([^\]]*)\]/g, (_, k: string, x: string) => (on(k) ? x : ""))
    .replace(/\{plans\}/g, list).replace(/\{Plans\}/g, list[0].toUpperCase() + list.slice(1))
    .replace(/\{km:(daily|weekly|monthly)\}/g, (_, p: RentalPlan) => kmLabel(kms[p]).replace("Unlimited", "unlimited"))
    .replace(/ {2,}/g, " ").trim();
}

/** Applies planText to every string of a content object and drops what became empty (paragraphs, sections, FAQs). */
export function planContent<T>(v: T, i: PlanTextInfo): T {
  if (typeof v === "string") return planText(v, i) as T;
  if (Array.isArray(v)) return v.map((x) => planContent(x, i)).filter((x) => {
    if (x === "") return false;
    const o = x as { q?: string; a?: string; h?: string; p?: string[] };
    return !(o && typeof o === "object" && (o.q === "" || o.a === "" || o.h === "" || (Array.isArray(o.p) && !o.p.length)));
  }) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, planContent(x, i)])) as T;
  return v;
}
