import { cfEnv } from "@/lib/cf";

// Admin switch for the Daily plan (D1 settings key plan.daily). Weekly and monthly plans are never affected.
// `until` = the Sri Lanka date the plan switches back on by itself; blank = stays off until turned on.
export type DailyPlan = { off: boolean; until: string };

export const todaySL = () => new Date(Date.now() + 5.5 * 3.6e6).toISOString().slice(0, 10);

export async function getDailyPlan(): Promise<DailyPlan> {
  try {
    const { DB } = await cfEnv();
    const v = DB ? (await DB.prepare("SELECT value FROM settings WHERE setting_key='plan.daily'").all<{ value: string }>()).results[0]?.value : null;
    if (v) {
      const s = JSON.parse(v) as Partial<DailyPlan>;
      if (s.off && (!s.until || todaySL() < s.until)) return { off: true, until: s.until || "" };
    }
  } catch {}
  return { off: false, until: "" };
}
