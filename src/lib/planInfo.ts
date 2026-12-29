import type { PublicBikeModel, RentalPlan } from "@/types/database";

export const ALL_PLANS: RentalPlan[] = ["daily", "weekly", "monthly"];
export const PLAN_INFO = {
  daily: { label: "Daily", suffix: "/day", unit: "DAY", code: "DAY", km: 100, per: "day" },
  weekly: { label: "Weekly", suffix: "/week", unit: "WEEK", code: "WEE", km: 700, per: "week" },
  monthly: { label: "Monthly", suffix: "/month", unit: "MONTH", code: "MON", km: 3000, per: "month" },
} as const;
export const rateOf = (b: Pick<PublicBikeModel, "daily_rate_lkr" | "weekly_rate_lkr" | "monthly_rate_lkr">, p: RentalPlan) => b[`${p}_rate_lkr`];
export const DEFAULT_HELMET_RATE = 250; // per extra helmet per day; admin can change it
