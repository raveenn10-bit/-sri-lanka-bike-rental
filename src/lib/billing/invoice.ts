// Pure invoice maths shared by admin UI, invoice page and WhatsApp summary.
export type BookingRow = {
  id: string; booking_number: string; customer_name: string | null; customer_phone: string | null; customer_email: string | null; customer_nic: string | null;
  model_id: string; model_name?: string; rental_plan: string; pickup_at: string; return_at: string; status: string;
  daily_rate_lkr: number; weekly_rate_lkr: number; monthly_rate_lkr: number; deposit_lkr: number;
  extra_days: number; odometer_out: number | null; odometer_in: number | null; late_fee_lkr: number; fuel_charge_lkr: number;
  damage_charge_lkr: number; discount_lkr: number; paid_lkr: number; payment_method: string | null; notes: string | null; created_at: string; unit_plate?: string | null; extra_km_manual?: number | null;
  rental_override_lkr?: number | null; discount_pct?: number | null; location_charge_lkr?: number | null; pickup_location?: string | null; dropoff_location?: string | null;
  helmets_out?: number | null; helmets_in?: number | null; helmet_rate_lkr?: number | null; extra_helmet_rate_lkr?: number | null; service_kind?: string | null; service_charge_lkr?: number | null; late_rate_lkr?: number | null; late_waived?: number | null; plan_km?: number | null;
  rate_daily?: number | null; rate_weekly?: number | null; rate_monthly?: number | null;
  started_at?: string | null; actual_return_at?: string | null; rating?: number | null; customer_type?: string | null;
};
const PLAN = { daily: { h: 24, km: 100 }, weekly: { h: 168, km: 700 }, monthly: { h: 720, km: 3000 } } as const;
export const EXCESS_KM_RATE = 25;
export const EXTRA_HELMET_RATE = 250; // default per extra helmet per day; the first helmet is free

export function computeInvoice(b: BookingRow) {
  const plan = (PLAN as Record<string, { h: number; km: number }>)[b.rental_plan] ?? PLAN.daily;
  // Prices saved with the booking; the bike's current prices only when none were saved
  const daily = b.rate_daily ?? b.daily_rate_lkr;
  const rate = b.rental_plan === "weekly" ? b.rate_weekly ?? b.weekly_rate_lkr : b.rental_plan === "monthly" ? b.rate_monthly ?? b.monthly_rate_lkr : daily;
  // return_at already includes extension days; bill those separately at the daily rate
  const hours = Math.max(1, (new Date(b.return_at).getTime() - new Date(b.pickup_at).getTime()) / 3.6e6 - (b.extra_days || 0) * 24);
  const units = Math.max(1, Math.ceil(hours / plan.h - 0.001));
  const calcBase = rate * units;
  const base = b.rental_override_lkr != null && Number(b.rental_override_lkr) > 0 ? Number(b.rental_override_lkr) : calcBase;
  const extension = (b.extra_days || 0) * daily;
  // plan_km = km per plan period saved with the booking: 0 = unlimited, empty = older booking (100 / 700 / 3,000)
  const planKm = b.plan_km == null ? plan.km : Number(b.plan_km);
  const allowanceKm = planKm > 0 ? units * planKm + (b.extra_days || 0) * 100 : null;
  const allowance = allowanceKm == null ? "Unlimited km" : `${allowanceKm} km`;
  const usedKm = b.odometer_in != null && b.odometer_out != null ? Math.max(0, b.odometer_in - b.odometer_out) : null;
  const excessKm = b.extra_km_manual != null && Number(b.extra_km_manual) > 0 ? Number(b.extra_km_manual) : usedKm == null || allowanceKm == null ? 0 : Math.max(0, usedKm - allowanceKm);
  const excessCharge = excessKm * EXCESS_KM_RATE;
  const location = Number(b.location_charge_lkr) || 0;
  const service = b.service_kind ? Number(b.service_charge_lkr) || 0 : 0;
  const hin = b.helmets_in == null || (b.helmets_in as unknown) === "" ? null : Number(b.helmets_in);
  const missingHelmets = hin == null ? 0 : Math.max(0, (b.helmets_out == null ? 1 : Number(b.helmets_out)) - hin);
  const helmetCharge = missingHelmets * (b.helmet_rate_lkr == null ? 4300 : Number(b.helmet_rate_lkr));
  // First helmet free; each extra one is charged per rental day (extension days included)
  const extraHelmets = Math.max(0, (b.helmets_out == null ? 1 : Number(b.helmets_out)) - 1);
  const rentalDays = units * (plan.h / 24) + (Number(b.extra_days) || 0);
  const extraHelmetRate = Number(b.extra_helmet_rate_lkr) || 0;
  const extraHelmetCharge = extraHelmets * extraHelmetRate * rentalDays;
  const lateFee = b.late_waived ? 0 : b.late_fee_lkr; // Admin removed the late fee
  const subtotal = base + extension + extraHelmetCharge + excessCharge + lateFee + b.fuel_charge_lkr + b.damage_charge_lkr + location + service + helmetCharge;
  const pct = Math.min(100, Math.max(0, Number(b.discount_pct) || 0));
  const pctDiscount = Math.round(((base + extension) * pct) / 100);
  const discount = pctDiscount + (Number(b.discount_lkr) || 0);
  const total = Math.max(0, subtotal - discount);
  const balance = total - b.paid_lkr;
  const lines = [
    { label: `${b.rental_plan[0].toUpperCase() + b.rental_plan.slice(1)} rental × ${units}`, qty: units, rate: base === calcBase ? rate : Math.round(base / units), amount: base },
    ...(b.extra_days ? [{ label: `Extension × ${b.extra_days} day(s)`, qty: b.extra_days, rate: daily, amount: extension }] : []),
    ...(extraHelmetCharge ? [{ label: `Extra helmet × ${extraHelmets} (${rentalDays} day${rentalDays === 1 ? "" : "s"})`, qty: extraHelmets * rentalDays, rate: extraHelmetRate, amount: extraHelmetCharge }] : []),
    ...(excessKm ? [{ label: `Excess mileage ${excessKm} km`, qty: excessKm, rate: EXCESS_KM_RATE, amount: excessCharge }] : []),
    ...(lateFee ? [{ label: "Late return charges", qty: 1, rate: lateFee, amount: lateFee }] : []),
    ...(b.fuel_charge_lkr ? [{ label: "Fuel shortage", qty: 1, rate: b.fuel_charge_lkr, amount: b.fuel_charge_lkr }] : []),
    ...(b.damage_charge_lkr ? [{ label: "Approved damage charges", qty: 1, rate: b.damage_charge_lkr, amount: b.damage_charge_lkr }] : []),
    ...(location ? [{ label: `Pickup / drop-off${b.pickup_location || b.dropoff_location ? ` (${[b.pickup_location, b.dropoff_location].filter(Boolean).join(" → ")})` : ""}`, qty: 1, rate: location, amount: location }] : []),
    ...(service ? [{ label: "Wash & wax / Oil spray (not done by customer)", qty: 1, rate: service, amount: service }] : []),
    ...(helmetCharge ? [{ label: `Missing helmets × ${missingHelmets}`, qty: missingHelmets, rate: Number(b.helmet_rate_lkr ?? 4300), amount: helmetCharge }] : []),
  ];
  return { units, rate, allowanceKm, allowance, usedKm, excessKm, lines, subtotal, discount, pctDiscount, discountPct: pct, calcBase, missingHelmets, helmetCharge, total, balance, deposit: b.deposit_lkr };
}

export function whatsappSummary(b: BookingRow, siteUrl = "") {
  const i = computeInvoice(b);
  const f = (n: number) => `Rs. ${n.toLocaleString("en-LK")}`;
  return [
    `*Sri Lanka Bike Rentals — Invoice ${b.booking_number}*`, ``,
    `👤 ${b.customer_name ?? ""}`, `🏍️ ${b.model_name ?? ""} (${b.rental_plan})`,
    `📅 ${new Date(b.pickup_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })} → ${new Date(b.return_at).toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}`,
    ...(i.usedKm != null ? [`🛣️ ${i.usedKm} km used / ${i.allowance} allowed`] : []), ``,
    ...i.lines.map((l) => `• ${l.label}: ${f(l.amount)}`),
    `Subtotal: ${f(i.subtotal)}`, ...(i.discount ? [`• Discount${i.discountPct ? ` (${i.discountPct}%)` : ""}: -${f(i.discount)}`] : []), ``,
    `*Total: ${f(i.total)}*`, `Paid: ${f(b.paid_lkr)}`, `*Balance: ${f(i.balance)}*`, `Refundable deposit: ${f(i.deposit)}`, ``,
    `Bank of Ceylon — Maharagama | EVOLUTION HOLDINGS PVT LTD | 89443722`, siteUrl,
  ].join("\n");
}
