import type { D1Database } from "@/lib/cf";

// Each booking keeps the bike prices of the day it was made (rate_daily / rate_weekly / rate_monthly), so changing fleet prices never changes an existing bill.
// One-time, idempotent column setup; the first run also saves today's prices on every booking that already exists.
export async function ensureRateColumns(DB: D1Database) {
  const add = (c: string) => DB.prepare(`ALTER TABLE bookings ADD COLUMN ${c} INTEGER`).run().then(() => true).catch(() => false);
  await add("rate_monthly"); await add("rate_weekly");
  if (await add("rate_daily")) await DB.prepare(`UPDATE bookings SET ${["daily", "weekly", "monthly"].map((p) => `rate_${p}=(SELECT m.${p}_rate_lkr FROM bike_models m WHERE m.id=bookings.model_id)`).join(", ")}`).run();
}
const offer = (p: string) => `(SELECT CAST(ROUND(m.${p}_rate_lkr*(100-MIN(90,COALESCE(m.discount_pct,0)))/100.0) AS INTEGER) FROM bike_models m WHERE m.id=bookings.model_id)`;
/** Saves the bike's current prices (less its % offer) on a booking. */
export const stampRates = (DB: D1Database, id: string) => DB.prepare(`UPDATE bookings SET rate_daily=${offer("daily")}, rate_weekly=${offer("weekly")}, rate_monthly=${offer("monthly")} WHERE id=?`).bind(id);
