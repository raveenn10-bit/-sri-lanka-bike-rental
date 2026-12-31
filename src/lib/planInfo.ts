import type { PublicBikeModel, RentalPlan } from "@/types/database";

export const ALL_PLANS: RentalPlan[] = ["daily", "weekly", "monthly"];
export const PLAN_INFO = {
  daily: { label: "Daily", suffix: "/day", unit: "DAY", code: "DAY", per: "day" },
  weekly: { label: "Weekly", suffix: "/week", unit: "WEEK", code: "WEE", per: "week" },
  monthly: { label: "Monthly", suffix: "/month", unit: "MONTH", code: "MON", per: "month" },
} as const;
export const rateOf = (b: Pick<PublicBikeModel, "daily_rate_lkr" | "weekly_rate_lkr" | "monthly_rate_lkr">, p: RentalPlan) => b[`${p}_rate_lkr`];
export const DEFAULT_HELMET_RATE = 250; // per extra helmet per day; admin can change it

// Kilometres included per plan (0 = unlimited); the admin can change them.
export type PlanKms = Record<RentalPlan, number>;
export const DEFAULT_KMS: PlanKms = { daily: 0, weekly: 700, monthly: 3000 };
export const kmLabel = (km: number) => (km > 0 ? `${km.toLocaleString("en-US")} km` : "Unlimited km");
