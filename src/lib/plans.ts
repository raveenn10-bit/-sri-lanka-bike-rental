import { cfEnv, type D1Database } from "@/lib/cf";
import type { RentalPlan } from "@/types/database";
import { ALL_PLANS, DEFAULT_HELMET_RATE, DEFAULT_KMS, type PlanKms } from "@/lib/planInfo";

// Admin switches (D1 settings): plan.daily / plan.weekly / plan.monthly and helmet.extra_rate.
// `until` = the Sri Lanka date a plan switches back on by itself; blank = stays off until turned on.
export type PlanState = { off: boolean; until: string };
export type PlanSettings = { state: Record<RentalPlan, PlanState>; plans: RentalPlan[]; helmetRate: number; kms: PlanKms };

export const todaySL = () => new Date(Date.now() + 5.5 * 3.6e6).toISOString().slice(0, 10);

export async function getPlanSettings(): Promise<PlanSettings> {
  const state: Record<RentalPlan, PlanState> = { daily: { off: false, until: "" }, weekly: { off: false, until: "" }, monthly: { off: false, until: "" } };
  let helmetRate = DEFAULT_HELMET_RATE; const kms: PlanKms = { ...DEFAULT_KMS };
  try {
    const { DB } = await cfEnv();
    if (DB) {
      const { results } = await DB.prepare("SELECT setting_key, value FROM settings WHERE setting_key IN ('plan.daily','plan.weekly','plan.monthly','helmet.extra_rate','km.daily','km.weekly','km.monthly')").all<{ setting_key: string; value: string }>();
      for (const r of results) {
        if (r.setting_key === "helmet.extra_rate") { const n = Number(r.value); if (r.value !== "" && n >= 0) helmetRate = n; continue; }
        if (r.setting_key.startsWith("km.")) { const n = Number(r.value); if (r.value !== "" && n >= 0) kms[r.setting_key.slice(3) as RentalPlan] = n; continue; }
        const p = r.setting_key.slice(5) as RentalPlan;
        const s = JSON.parse(r.value) as Partial<PlanState>;
        if (s.off && (!s.until || todaySL() < s.until)) state[p] = { off: true, until: s.until || "" };
      }
    }
  } catch {}
  return { state, plans: ALL_PLANS.filter((p) => !state[p].off), helmetRate, kms };
}

// Each booking keeps the km allowance of the day it was made (plan_km, 0 = unlimited), so later changes never alter an existing bill.
// Older bookings have no value and stay on 100 / 700 / 3,000 km. One-time, idempotent column setup.
export const ensurePlanKmColumn = (DB: D1Database) => DB.prepare("ALTER TABLE bookings ADD COLUMN plan_km INTEGER").run().catch(() => null);
export const stampPlanKm = (DB: D1Database, id: string, km: number) => DB.prepare("UPDATE bookings SET plan_km=? WHERE id=?").bind(km, id);
