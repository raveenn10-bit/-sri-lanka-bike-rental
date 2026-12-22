// Shared rental rules (Dec 2026 requirements): documents, bans, availability, locations, fx.
import type { D1Database } from "@/lib/cf";

export type CustomerRow = { id: string; full_name: string; nic: string | null; phone: string; customer_type?: string | null; is_banned?: number | null; ban_reason?: string | null;
  id_front_key?: string | null; licence_key?: string | null; bill_key?: string | null; guarantor_id_front_key?: string | null; photo_key?: string | null };

/** Local: NIC, licence, guarantor NIC, utility bill/paysheet (min 3). Foreign: passport + licence. */
export function docStatus(c: CustomerRow) {
  const foreign = c.customer_type === "foreign";
  const local = [c.id_front_key, c.licence_key, c.guarantor_id_front_key, c.bill_key].filter(Boolean).length;
  const passportLicence = !!c.id_front_key && !!c.licence_key;
  return { foreign, count: foreign ? [c.id_front_key, c.licence_key, c.bill_key, c.guarantor_id_front_key].filter(Boolean).length : local, passportLicence };
}
/** Returns an error message, or null when the customer may start a rental. */
export function docGate(c: CustomerRow, foreignOverride: boolean) {
  const s = docStatus(c);
  if (s.count >= 3) return null;
  if (!s.foreign) return `Local customers need at least 3 documents uploaded (NIC, licence, guarantor NIC, utility bill/paysheet). This customer has ${s.count}.`;
  if (!s.passportLicence) return "Foreign customers need their passport and driving licence uploaded.";
  if (!foreignOverride) return "Foreign customer: tick the authorised override to continue with passport + licence only.";
  return null;
}

/** How many bikes of this model (or this plate) are already booked over the period. */
export async function checkAvailability(DB: D1Database, modelId: string, startIso: string, endIso: string, plate?: string | null, excludeId?: string | null, qty = 1) {
  const m = (await DB.prepare("SELECT available_quantity, name FROM bike_models WHERE id=?").bind(modelId).all<{ available_quantity: number; name: string }>()).results[0];
  if (!m) return "Bike model not found";
  // Confirmed bookings (approved) and active rentals hold a bike for their whole period, so overlapping dates can't be double-booked.
  const ov = `status IN ('approved','active') AND pickup_at < ? AND return_at > ? AND id <> ?`;
  const n = (await DB.prepare(`SELECT COUNT(*) n FROM bookings WHERE model_id=? AND ${ov}`).bind(modelId, endIso, startIso, excludeId || "").all<{ n: number }>()).results[0]?.n ?? 0;
  const free = Math.max(0, m.available_quantity - n);
  if (qty > free) return free === 0 ? `No ${m.name} available for these dates (all ${m.available_quantity} are booked or rented)` : `Only ${free} × ${m.name} available for these dates (${n} of ${m.available_quantity} already booked)`;
  if (plate) {
    const p = (await DB.prepare(`SELECT booking_number FROM bookings WHERE REPLACE(REPLACE(UPPER(unit_plate),' ',''),'-','')=? AND ${ov} LIMIT 1`).bind(normPlate(plate).replace(/[^A-Z0-9]/g, ""), endIso, startIso, excludeId || "").all<{ booking_number: string }>()).results[0];
    if (p) return `Bike ${normPlate(plate)} is already booked for these dates (${p.booking_number})`;
  }
  return null;
}
/** "bfu6238", "BFU-6238", "bfu  6238" → "BFU 6238" */
export function normPlate(p: string) {
  const s = String(p || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = s.match(/^([A-Z]{1,3})(\d{1,4})$/);
  return m ? `${m[1]} ${m[2]}` : String(p || "").toUpperCase().replace(/\s+/g, " ").trim();
}

export type Location = { id: string; name: string; pickup_charge_lkr: number; dropoff_charge_lkr: number; is_active: number };
export async function getLocations(DB: D1Database, activeOnly = true) {
  try { return (await DB.prepare(`SELECT * FROM locations ${activeOnly ? "WHERE is_active=1" : ""} ORDER BY sort, name`).all<Location>()).results; } catch { return []; }
}
export async function locationCharge(DB: D1Database, pickupId?: string | null, dropoffId?: string | null) {
  const all = await getLocations(DB);
  const p = all.find((l) => l.id === pickupId), d = all.find((l) => l.id === dropoffId);
  return { pickup: p?.name ?? null, dropoff: d?.name ?? null, charge: (p?.pickup_charge_lkr || 0) + (d?.dropoff_charge_lkr || 0) };
}

/** USD per LKR rate from a public source, cached ~6h by the platform; falls back to the saved setting. */
export async function getFx(DB?: D1Database): Promise<{ rate: number; updated: string; source: string }> {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 21600 } } as RequestInit);
    const d = (await r.json()) as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
    if (d.result === "success" && d.rates?.LKR) {
      const out = { rate: d.rates.LKR, updated: new Date(d.time_last_update_utc || Date.now()).toISOString(), source: "open.er-api.com" };
      if (DB) await DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES ('fx.usd_lkr','fx.usd_lkr',?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(out)).run().catch(() => null);
      return out;
    }
  } catch {}
  try { if (DB) { const v = (await DB.prepare("SELECT value FROM settings WHERE setting_key='fx.usd_lkr'").all<{ value: string }>()).results[0]?.value; if (v) return JSON.parse(v); } } catch {}
  return { rate: 300, updated: "", source: "fallback" };
}
