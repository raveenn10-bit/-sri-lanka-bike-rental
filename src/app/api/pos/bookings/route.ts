import { ensureRateColumns, stampRates } from "@/lib/rates";
import { ensurePlanKmColumn, getPlanSettings, stampPlanKm } from "@/lib/plans";
import { NextResponse } from "next/server";
import { can, getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { checkAvailability, locationCharge, getFx } from "@/lib/rental";
import { sendSms, render, toIntl } from "@/lib/sms";
import { toIsoSL } from "@/lib/time";

// Future bookings from the POS: minimal details now (name, phone, dates, bike, quantity, optional advance).
// Documents, deposit and agreed amounts are added at handover (PATCH /api/pos action "start").
const fmt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const OPEN = ["pending", "approved"];
const validPhone = (p: string) => /^94\d{9}$/.test(toIntl(p));

async function confirmationText(DB: D1, rows: { booking_number: string; customer_name: string; model_name: string; pickup_at: string; return_at: string; pickup_location: string | null; paid_lkr: number; total: number }[]) {
  const b = rows[0];
  const t = (await DB.prepare("SELECT body FROM sms_templates WHERE id='booking_confirmed'").all<{ body: string }>()).results[0]?.body
    || "Dear {name}, your booking {booking} is confirmed. Bike: {bike}. Pickup: {pickup_date}. Return: {return_date}. Pickup at {pickup_location}. Once confirmed, cancellations, refunds and changes are not permitted. Call 0774578474 - SLBR";
  const paid = rows.reduce((a, r) => a + (r.paid_lkr || 0), 0), balance = Math.max(0, rows.reduce((a, r) => a + r.total, 0) - paid);
  const rs = (v: number) => v.toLocaleString("en-US");
  // Advance already paid: always shown, even if the saved template has no place for it (added before the terms).
  const line = `Advance paid: Rs.${rs(paid)}. Balance: Rs.${rs(balance)}. `;
  const at = t.search(/Once confirmed/i) >= 0 ? t.search(/Once confirmed/i) : t.search(/Call \d/i);
  const body = !paid || t.includes("{amount}") ? t : at >= 0 ? t.slice(0, at) + line + t.slice(at) : `${t.trimEnd()} ${line.trim()}`;
  const vars = { name: b.customer_name, booking: rows.map((r) => r.booking_number).join(", "), bike: rows.length > 1 ? `${rows.length} x ${b.model_name}` : b.model_name,
    pickup_date: fmt(b.pickup_at), return_date: fmt(b.return_at), pickup_location: b.pickup_location || "our Pannipitiya office", amount: rs(paid), balance: rs(balance) };
  return render(body, vars);
}
// Bill of a saved booking: rates come from the bike model, less its current % offer.
function billOf(cur: BookingRow & { model_discount_pct: number | null }) {
  const off = (v: number) => Math.round((v * (100 - Math.min(90, Number(cur.model_discount_pct) || 0))) / 100);
  return computeInvoice({ ...cur, daily_rate_lkr: off(cur.daily_rate_lkr), weekly_rate_lkr: off(cur.weekly_rate_lkr), monthly_rate_lkr: off(cur.monthly_rate_lkr) }).total;
}
type D1 = NonNullable<Awaited<ReturnType<typeof cfEnv>>["DB"]>;

export async function POST(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const acc = await getAccess();
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const name = String(b.customer_name || "").trim(), phone = String(b.phone || "").trim();
  if (name.length < 2) return NextResponse.json({ error: "Enter the customer's name" }, { status: 400 });
  if (!validPhone(phone)) return NextResponse.json({ error: "Enter a valid phone number (e.g. 0771234567)" }, { status: 400 });
  if (!b.model_id || !b.pickup_at || !b.return_at) return NextResponse.json({ error: "Choose the bike and the start and end dates" }, { status: 400 });
  const start = toIsoSL(b.pickup_at), end = toIsoSL(b.return_at);
  if (Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end))) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  if (new Date(end) <= new Date(start)) return NextResponse.json({ error: "End date must be after the start date" }, { status: 400 });
  if (new Date(start).getTime() < Date.now() - 6 * 3.6e6) return NextResponse.json({ error: "Start date is in the past" }, { status: 400 });
  const qty = Math.max(1, Math.min(10, Math.round(Number(b.qty) || 1)));
  const banned = (await DB.prepare("SELECT ban_reason FROM customers WHERE is_banned=1 AND phone=? LIMIT 1").bind(phone).all<{ ban_reason: string }>()).results[0];
  if (banned) return NextResponse.json({ error: `This customer is blacklisted: ${banned.ban_reason || ""}` }, { status: 403 });
  const bike = (await DB.prepare("SELECT * FROM bike_models WHERE id=? AND is_active=1").bind(b.model_id).all<Record<string, number & string>>()).results[0];
  if (!bike) return NextResponse.json({ error: "This bike model is not active" }, { status: 409 });
  { const err = await checkAvailability(DB, bike.id, start, end, null, null, qty); if (err) return NextResponse.json({ error: err }, { status: 409 }); }
  const cust = (await DB.prepare("SELECT id, nic, customer_type FROM customers WHERE phone=? LIMIT 1").bind(phone).all<{ id: string; nic: string | null; customer_type: string }>()).results[0];
  const loc = await locationCharge(DB, b.pickup_location, b.dropoff_location);
  const off = (v: number) => Math.round((v * (100 - Math.min(90, Number(bike.discount_pct) || 0))) / 100);
  const plan = ["daily", "weekly", "monthly"].includes(b.plan) ? b.plan : "daily";
  const advance = Math.max(0, Math.round(Number(b.advance) || 0));
  const agreed = Math.max(0, Math.round(Number(b.rental_override) || 0)) || null; // price agreed with the customer, per bike
  const fx = await getFx(DB).catch(() => null);
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rows: { id: string; booking_number: string; total: number }[] = [];
  const st = [];
  const planKm = (await getPlanSettings()).kms[plan as "daily"]; await ensurePlanKmColumn(DB); await ensureRateColumns(DB);
  for (let i = 0; i < qty; i++) {
    const id = uid(), num = `BK-${day}-${id.slice(0, 5).toUpperCase()}`;
    const row = { rental_plan: plan, pickup_at: start, return_at: end, daily_rate_lkr: off(bike.daily_rate_lkr), weekly_rate_lkr: off(bike.weekly_rate_lkr), monthly_rate_lkr: off(bike.monthly_rate_lkr),
      deposit_lkr: 0, extra_days: 0, odometer_out: null, odometer_in: null, late_fee_lkr: 0, fuel_charge_lkr: 0, damage_charge_lkr: 0, discount_lkr: 0, paid_lkr: 0,
      rental_override_lkr: agreed, location_charge_lkr: i === 0 ? loc.charge : 0 } as unknown as BookingRow;
    const total = computeInvoice(row).total;
    const paid = i === 0 ? advance : 0;
    rows.push({ id, booking_number: num, total });
    st.push(DB.prepare(`INSERT INTO bookings (id,booking_number,customer_id,model_id,customer_name,customer_phone,customer_nic,customer_type,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,status,paid_lkr,payment_method,
        idempotency_key,pickup_location,dropoff_location,location_charge_lkr,usd_rate,notes,rental_override_lkr) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,'approved',?,?,?,?,?,?,?,?,?)`)
      .bind(id, num, cust?.id ?? null, bike.id, name, phone, cust?.nic ?? null, cust?.customer_type ?? (b.customer_type === "foreign" ? "foreign" : "local"), plan, start, end, total, paid, b.method || "cash",
        b.idempotency_key ? `${b.idempotency_key}-${i}` : null, loc.pickup, loc.dropoff, i === 0 ? loc.charge : 0, fx?.rate ?? null,
        [qty > 1 ? `Group booking ${i + 1}/${qty}` : "", String(b.notes || "").slice(0, 300)].filter(Boolean).join(" · ") || null, agreed));
    st.push(stampPlanKm(DB, id, planKm), stampRates(DB, id));
    if (paid) st.push(DB.prepare("INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES (?,?,?,?,'advance',?,'confirmed')").bind(uid(), id, paid, b.method || "cash", `RCPT-${num}`));
  }
  st.push(DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'pos_booking_create','bookings',?,?)").bind(acc?.user ?? "pos", rows[0].id, JSON.stringify({ qty, model: bike.name, start, end, advance })));
  try { await DB.batch(st); } catch (e) { return NextResponse.json({ error: String(e).includes("idempotency") ? "This booking was already saved" : "Could not save: " + (e as Error).message }, { status: 409 }); }
  // Re-check after saving: if two staff booked the last bike at the same moment, undo this one.
  const cnt = (await DB.prepare("SELECT COUNT(*) n FROM bookings WHERE model_id=? AND status IN ('approved','active') AND pickup_at < ? AND return_at > ?").bind(bike.id, end, start).all<{ n: number }>()).results[0]?.n ?? 0;
  if (cnt > bike.available_quantity) {
    await DB.batch([DB.prepare(`DELETE FROM payments WHERE booking_id IN (${rows.map(() => "?").join(",")})`).bind(...rows.map((r) => r.id)), DB.prepare(`DELETE FROM bookings WHERE id IN (${rows.map(() => "?").join(",")})`).bind(...rows.map((r) => r.id))]);
    return NextResponse.json({ error: `Another booking just took the last ${bike.name} for these dates — please choose another bike or dates` }, { status: 409 });
  }
  const text = await confirmationText(DB, rows.map((r, i) => ({ booking_number: r.booking_number, customer_name: name, model_name: bike.name, pickup_at: start, return_at: end, pickup_location: loc.pickup, paid_lkr: i === 0 ? advance : 0, total: r.total })));
  let sms = "not sent";
  if (b.send_sms !== "0") sms = (await sendSms(DB, phone, text, "booking_confirmed").catch(() => "failed"));
  return NextResponse.json({ ok: true, bookings: rows, total: rows.reduce((a, r) => a + r.total, 0), advance, confirmation: text, sms }, { status: 201 });
}

// Edit a booking before the rental starts (name, phone, bike, dates, plan, locations, notes).
export async function PATCH(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const acc = await getAccess();
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const cur = (await DB.prepare("SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr, m.discount_pct AS model_discount_pct FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE b.id=?").bind(b.id).all<BookingRow & { model_name: string; status: string; customer_id: string | null; model_discount_pct: number | null }>()).results[0];
  if (!cur) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  if (b.action === "confirm") { // (re)send the confirmation by SMS and return the text for WhatsApp / copy
    const text = await confirmationText(DB, [{ booking_number: cur.booking_number, customer_name: cur.customer_name || "", model_name: cur.model_name, pickup_at: cur.pickup_at, return_at: cur.return_at,
      pickup_location: (cur as { pickup_location?: string | null }).pickup_location ?? null, paid_lkr: cur.paid_lkr || 0, total: billOf(cur) }]);
    const sms = b.send_sms === "1" && cur.customer_phone ? await sendSms(DB, cur.customer_phone, text, "booking_confirmed").catch(() => "failed") : "not sent";
    return NextResponse.json({ ok: true, confirmation: text, sms });
  }
  if (b.action === "approve") { // confirm a website request: reserve the bike and send the confirmation
    if (cur.status !== "pending") return NextResponse.json({ error: "Only website requests (pending) need confirming" }, { status: 400 });
    const err = await checkAvailability(DB, String(cur.model_id), cur.pickup_at, cur.return_at, cur.unit_plate, cur.id); if (err) return NextResponse.json({ error: err }, { status: 409 });
    await DB.batch([DB.prepare("UPDATE bookings SET status='approved', updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(cur.id),
      DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'pos_booking_approve','bookings',?,'')").bind(acc?.user ?? "pos", cur.id)]);
    const text = await confirmationText(DB, [{ booking_number: cur.booking_number, customer_name: cur.customer_name || "", model_name: cur.model_name, pickup_at: cur.pickup_at, return_at: cur.return_at,
      pickup_location: (cur as { pickup_location?: string | null }).pickup_location ?? null, paid_lkr: cur.paid_lkr || 0, total: billOf(cur) }]);
    const sms = cur.customer_phone ? await sendSms(DB, cur.customer_phone, text, "booking_confirmed").catch(() => "failed") : "not sent";
    return NextResponse.json({ ok: true, confirmation: text, sms });
  }
  if (!OPEN.includes(cur.status)) return NextResponse.json({ error: "This rental has already started — only the Admin can change it in Admin → Rentals" }, { status: 403 });
  const upd: Record<string, unknown> = {};
  if (b.customer_name !== undefined) { const n = String(b.customer_name).trim(); if (n.length < 2) return NextResponse.json({ error: "Enter the customer's name" }, { status: 400 }); upd.customer_name = n; }
  if (b.phone !== undefined && b.phone !== cur.customer_phone) { if (!validPhone(b.phone)) return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 }); upd.customer_phone = String(b.phone).trim(); }
  if (b.plan && ["daily", "weekly", "monthly"].includes(b.plan)) {
    upd.rental_plan = b.plan;
    if (b.plan !== cur.rental_plan) { await ensurePlanKmColumn(DB); upd.plan_km = (await getPlanSettings()).kms[b.plan as "daily"]; }
  }
  if (b.rental_override !== undefined) { const v = Math.max(0, Math.round(Number(b.rental_override) || 0)) || null; if (v !== (cur.rental_override_lkr || null)) upd.rental_override_lkr = v; }
  if (b.notes !== undefined) upd.notes = String(b.notes).slice(0, 300) || null;
  let model = cur.model_id as unknown as string, start = cur.pickup_at, end = cur.return_at;
  // Another bike model brings its own current prices; otherwise the prices saved with the booking stay.
  const offPct = (pct: unknown) => (v: number) => Math.round((v * (100 - Math.min(90, Number(pct) || 0))) / 100);
  let rates = { daily_rate_lkr: offPct(cur.model_discount_pct)(cur.daily_rate_lkr), weekly_rate_lkr: offPct(cur.model_discount_pct)(cur.weekly_rate_lkr), monthly_rate_lkr: offPct(cur.model_discount_pct)(cur.monthly_rate_lkr) };
  if (b.model_id && b.model_id !== model) { const m = (await DB.prepare("SELECT * FROM bike_models WHERE id=? AND is_active=1").bind(b.model_id).all<Record<string, number & string>>()).results[0];
    if (!m) return NextResponse.json({ error: "Bike model not active" }, { status: 400 });
    const off = offPct(m.discount_pct);
    rates = { daily_rate_lkr: off(m.daily_rate_lkr), weekly_rate_lkr: off(m.weekly_rate_lkr), monthly_rate_lkr: off(m.monthly_rate_lkr) };
    await ensureRateColumns(DB); Object.assign(upd, { rate_daily: rates.daily_rate_lkr, rate_weekly: rates.weekly_rate_lkr, rate_monthly: rates.monthly_rate_lkr });
    upd.model_id = m.id; model = m.id; }
  if (b.pickup_at) start = toIsoSL(b.pickup_at); if (b.return_at) end = toIsoSL(b.return_at);
  if (Number.isNaN(Date.parse(start)) || Number.isNaN(Date.parse(end)) || new Date(end) <= new Date(start)) return NextResponse.json({ error: "End date must be after the start date" }, { status: 400 });
  if (start !== cur.pickup_at) upd.pickup_at = start; if (end !== cur.return_at) upd.return_at = end;
  if (b.pickup_location !== undefined || b.dropoff_location !== undefined) {
    const loc = await locationCharge(DB, b.pickup_location, b.dropoff_location); Object.assign(upd, { pickup_location: loc.pickup, dropoff_location: loc.dropoff, location_charge_lkr: loc.charge }); }
  if (upd.model_id || upd.pickup_at || upd.return_at) { const err = await checkAvailability(DB, model, start, end, cur.unit_plate, cur.id); if (err) return NextResponse.json({ error: err }, { status: 409 }); }
  const keys = Object.keys(upd); if (!keys.length) return NextResponse.json({ ok: true });
  const next = { ...cur, ...upd, ...rates } as BookingRow;
  const est = computeInvoice(next).total;
  if (Number.isFinite(est)) upd.estimated_rental_lkr = est;
  const k2 = Object.keys(upd);
  await DB.batch([DB.prepare(`UPDATE bookings SET ${k2.map((k) => `${k}=?`).join(",")}, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(...k2.map((k) => upd[k]), cur.id),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'pos_booking_edit','bookings',?,?)").bind(acc?.user ?? "pos", cur.id, JSON.stringify(upd))]);
  return NextResponse.json({ ok: true });
}

// Free bikes per model for a date range (for the New booking form).
export async function GET(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const u = new URL(req.url); const from = toIsoSL(u.searchParams.get("from")), to = toIsoSL(u.searchParams.get("to")); const exclude = u.searchParams.get("exclude") || "";
  if (!from || !to || new Date(to) <= new Date(from)) return NextResponse.json({ models: [] });
  const { results } = await DB.prepare(`SELECT m.id, m.name, m.category, m.available_quantity, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr,
      (SELECT COUNT(*) FROM bookings b WHERE b.model_id=m.id AND b.status IN ('approved','active') AND b.pickup_at < ? AND b.return_at > ? AND b.id <> ?) AS booked
    FROM bike_models m WHERE m.is_active=1 ORDER BY CASE WHEN m.category='scooter' THEN 0 ELSE 1 END, COALESCE(m.sort_order,0), m.daily_rate_lkr`).bind(to, from, exclude).all<{ available_quantity: number; booked: number }>();
  // Who holds the bikes on these dates, so staff can see why a bike is not free
  const holders = (await DB.prepare(`SELECT id, model_id, booking_number, customer_name, customer_phone, unit_plate, status, pickup_at, return_at FROM bookings
    WHERE status IN ('approved','active') AND pickup_at < ? AND return_at > ? AND id <> ? ORDER BY status, pickup_at`).bind(to, from, exclude).all()).results;
  return NextResponse.json({ models: results.map((m) => ({ ...m, free: Math.max(0, m.available_quantity - m.booked) })), holders });
}
