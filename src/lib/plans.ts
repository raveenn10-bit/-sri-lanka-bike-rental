import { cfEnv } from "@/lib/cf";
import type { RentalPlan } from "@/types/database";
import { ALL_PLANS, DEFAULT_HELMET_RATE } from "@/lib/planInfo";

// Admin switches (D1 settings): plan.daily / plan.weekly / plan.monthly and helmet.extra_rate.
// `until` = the Sri Lanka date a plan switches back on by itself; blank = stays off until turned on.
export type PlanState = { off: boolean; until: string };
export type PlanSettings = { state: Record<RentalPlan, PlanState>; plans: RentalPlan[]; helmetRate: number };

export const todaySL = () => new Date(Date.now() + 5.5 * 3.6e6).toISOString().slice(0, 10);

export async function getPlanSettings(): Promise<PlanSettings> {
  const state: Record<RentalPlan, PlanState> = { daily: { off: false, until: "" }, weekly: { off: false, until: "" }, monthly: { off: false, until: "" } };
  let helmetRate = DEFAULT_HELMET_RATE;
  try {
    const { DB } = await cfEnv();
    if (DB) {
      const { results } = await DB.prepare("SELECT setting_key, value FROM settings WHERE setting_key IN ('plan.daily','plan.weekly','plan.monthly','helmet.extra_rate')").all<{ setting_key: string; value: string }>();
      for (const r of results) {
        if (r.setting_key === "helmet.extra_rate") { const n = Number(r.value); if (r.value !== "" && n >= 0) helmetRate = n; continue; }
        const p = r.setting_key.slice(5) as RentalPlan;
        const s = JSON.parse(r.value) as Partial<PlanState>;
        if (s.off && (!s.until || todaySL() < s.until)) state[p] = { off: true, until: s.until || "" };
      }
    }
  } catch {}
  return { state, plans: ALL_PLANS.filter((p) => !state[p].off), helmetRate };
}
