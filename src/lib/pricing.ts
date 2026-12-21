import type { PublicBikeModel, RentalPlan } from "@/types/database";
import { BUSINESS_INFO, RENTAL_POLICY, RENTAL_RULES } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";

export interface RentalQuote {
  unitsCount: number;
  unitLabel: string;
  unitRateLkr: number;
  estimatedRentalLkr: number;
  securityDepositLkr: number;
  totalEstimatedLkr: number;
  mileageAllowanceKm: number;
}

export function calculateRentalQuote(
  bike: Pick<PublicBikeModel, "daily_rate_lkr" | "weekly_rate_lkr" | "monthly_rate_lkr" | "deposit_lkr">,
  plan: RentalPlan,
  pickupIso: string,
  returnIso: string
): RentalQuote {
  const start = new Date(pickupIso).getTime();
  const end = new Date(returnIso).getTime();
  const diffMs = Math.max(0, end - start);
  const diffHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
  const diffDays = Math.max(1, Math.ceil(diffHours / RENTAL_RULES.dailyHours));

  let unitsCount = diffDays;
  let unitRateLkr = bike.daily_rate_lkr;
  let unitLabel = diffDays === 1 ? "day (24h)" : "days (24h each)";
  let mileageAllowanceKm = diffDays * RENTAL_RULES.mileageAllowance.daily;

  if (plan === "weekly") {
    unitsCount = Math.max(1, Math.ceil(diffDays / RENTAL_RULES.weeklyDays));
    unitRateLkr = bike.weekly_rate_lkr;
    unitLabel = unitsCount === 1 ? "week (7x24h)" : "weeks";
    mileageAllowanceKm = unitsCount * RENTAL_RULES.mileageAllowance.weekly;
  } else if (plan === "monthly") {
    unitsCount = Math.max(1, Math.ceil(diffDays / RENTAL_RULES.monthlyDays));
    unitRateLkr = bike.monthly_rate_lkr;
    unitLabel = unitsCount === 1 ? "month (30x24h)" : "months";
    mileageAllowanceKm = unitsCount * RENTAL_RULES.mileageAllowance.monthly;
  }

  const estimatedRentalLkr = unitsCount * unitRateLkr;
  const securityDepositLkr = RENTAL_POLICY.depositLocalLkr; // foreign customers: RENTAL_POLICY.depositForeignLkr (set at handover)

  return {
    unitsCount,
    unitLabel,
    unitRateLkr,
    estimatedRentalLkr,
    securityDepositLkr,
    totalEstimatedLkr: estimatedRentalLkr + securityDepositLkr,
    mileageAllowanceKm,
  };
}

export interface ReturnBillingCalculation {
  latePeriodsCount: number;
  lateChargeLkr: number;
  extensionMileageBonusKm: number;
  totalAllowedKm: number;
  actualKmTravelled: number;
  excessKm: number;
  excessMileageChargeLkr: number;
  totalAutoChargesLkr: number;
}

/**
 * Automatic Late Return & Excess Mileage Billing Engine (Part 3 & Part 7)
 * - 1-hour grace period after expected return deadline
 * - Rs. 3,000 per additional 24 hours (each adds 100 km allowance)
 * - Excess mileage at Rs. 25/km
 */
export function calculateAutomaticReturnCharges(params: {
  expectedReturnIso: string;
  actualReturnIso: string;
  baseAllowanceKm: number;
  pickupOdometer: number;
  returnOdometer: number;
}): ReturnBillingCalculation {
  const expectedMs = new Date(params.expectedReturnIso).getTime();
  const actualMs = new Date(params.actualReturnIso).getTime();
  const graceMs = RENTAL_RULES.gracePeriodMinutes * 60 * 1000;

  let latePeriodsCount = 0;
  if (actualMs >= expectedMs + graceMs) {
    const overdueAfterGraceMs = actualMs - (expectedMs + graceMs);
    latePeriodsCount = 1 + Math.floor(overdueAfterGraceMs / (RENTAL_RULES.dailyHours * 60 * 60 * 1000));
  }

  const lateChargeLkr = latePeriodsCount * RENTAL_RULES.lateChargePer24hLkr;
  const extensionMileageBonusKm = latePeriodsCount * RENTAL_RULES.mileageAllowance.perExtension24h;
  const totalAllowedKm = params.baseAllowanceKm + extensionMileageBonusKm;

  const actualKmTravelled = Math.max(0, params.returnOdometer - params.pickupOdometer);
  const excessKm = Math.max(0, actualKmTravelled - totalAllowedKm);
  const excessMileageChargeLkr = excessKm * RENTAL_RULES.excessMileageRateLkr;

  return {
    latePeriodsCount,
    lateChargeLkr,
    extensionMileageBonusKm,
    totalAllowedKm,
    actualKmTravelled,
    excessKm,
    excessMileageChargeLkr,
    totalAutoChargesLkr: lateChargeLkr + excessMileageChargeLkr,
  };
}

export function buildWhatsAppBookingUrl(params: {
  bikeName: string;
  plan: RentalPlan;
  pickupAt: string;
  returnAt: string;
  customerName?: string;
  customerPhone?: string;
  estimatedRentalLkr: number;
  depositLkr: number;
  bookingNumber?: string;
  notes?: string;
}): string {
  const lines = [
    `*${BUSINESS_INFO.name} — Booking Inquiry*`,
    params.bookingNumber ? `Ref: ${params.bookingNumber}` : null,
    `Bike Model: ${params.bikeName}`,
    `Plan: ${params.plan.toUpperCase()}`,
    `Pickup: ${params.pickupAt.replace("T", " ")}`,
    `Return: ${params.returnAt.replace("T", " ")}`,
    `Estimated Rental: ${formatLKR(params.estimatedRentalLkr)}`,
    `Refundable Deposit: ${formatLKR(params.depositLkr)}`,
    `One Free Helmet: Included`,
    params.customerName ? `Name: ${params.customerName}` : null,
    params.customerPhone ? `Phone: ${params.customerPhone}` : null,
    params.notes ? `Notes: ${params.notes}` : null,
  ].filter(Boolean);

  return `https://wa.me/${BUSINESS_INFO.whatsappNumberRaw}?text=${encodeURIComponent(lines.join("\n"))}`;
}
