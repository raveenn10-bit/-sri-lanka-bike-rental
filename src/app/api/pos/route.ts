import { ensureRateColumns, stampRates } from "@/lib/rates";
import { ensurePlanKmColumn, getPlanSettings, stampPlanKm } from "@/lib/plans";
import { parseSL, toIsoSL } from "@/lib/time";
import { NextResponse } from "next/server";
import { can, getAccess } from "@/lib/auth/requireAdmin";
import { checkAvailability, docGate, docStatus, getFx, getLocations, locationCharge, normPlate, type CustomerRow } from "@/lib/rental";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { cfEnv, uid } from "@/lib/cf";
import { autoSms, resetDueReminders } from "@/lib/sms";
import { ADMIN_SKIP, otpGate } from "@/lib/otp";

const fmtDate = (s: string) => parseSL(s).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

export async function GET(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const q = new URL(req.url).searchParams.get("lookup");
  const { DB } = await cfEnv();
  if (new URL(req.url).searchParams.get("active") && DB) {
    const { results } = await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id
      WHERE b.status IN ('active','approved','returned') OR (b.status='pending' AND b.return_at > datetime('now','-1 day')) ORDER BY b.return_at`).all();
    return NextResponse.json({ rentals: results });
  }
  if (q && DB) {
    const { results } = await DB.prepare("SELECT * FROM customers WHERE nic=? OR phone=? LIMIT 1").bind(q.trim().toUpperCase(), q.trim()).all<CustomerRow>();
    const c = results[0] ?? null;
    const ratings = c ? (await DB.prepare("SELECT rating, rating_note, booking_number, actual_return_at FROM bookings WHERE rating IS NOT NULL AND (customer_id=? OR (customer_nic IS NOT NULL AND customer_nic=?) OR customer_phone=?) ORDER BY created_at DESC LIMIT 10").bind(c.id, c.nic, c.phone).all()).results : [];
    return NextResponse.json({ customer: c, docs: c ? docStatus(c) : null, ratings });
  }
  return NextResponse.json({ bikes: await getPublicCatalogue(), locations: DB ? await getLocations(DB) : [] });
}

export async function POST(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const acc = await getAccess();
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  if (!b.model_id || !b.pickup_at || !b.return_at) return NextResponse.json({ error: "Bike and dates are required" }, { status: 400 });
  b.pickup_at = toIsoSL(b.pickup_at); b.return_at = toIsoSL(b.return_at);
  if (Number.isNaN(Date.parse(b.pickup_at)) || Number.isNaN(Date.parse(b.return_at))) return NextResponse.json({ error: "Invalid pickup/return date" }, { status: 400 });
  if (new Date(b.return_at) <= new Date(b.pickup_at)) return NextResponse.json({ error: "Return must be after pickup" }, { status: 400 });
  const cust = (await DB.prepare("SELECT * FROM customers WHERE id=?1 OR (nic IS NOT NULL AND nic=?2) OR phone=?3 ORDER BY id=?1 DESC LIMIT 1").bind(b.customer_id || "", (b.nic || "").toUpperCase() || null, b.phone || "").all<CustomerRow>()).results[0];
  if (!cust) return NextResponse.json({ error: "Register this customer first (👤 Customers tab) and upload their documents" }, { status: 400 });
  if (cust.is_banned) return NextResponse.json({ error: `This customer is banned: ${cust.ban_reason || "no reason recorded"}` }, { status: 403 });
  { const err = docGate(cust, b.foreign_override === "1" || (b.foreign_override as unknown) === true); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
  const bike = (await DB.prepare("SELECT * FROM bike_models WHERE id=? AND is_active=1").bind(b.model_id).all<Record<string, number & string>>()).results[0];
  if (!bike) return NextResponse.json({ error: "This bike model is not active" }, { status: 409 });
  const plate = b.unit_plate && String(b.unit_plate).trim() ? normPlate(b.unit_plate) : null;
  { const err = await checkAvailability(DB, bike.id, b.pickup_at, b.return_at, plate); if (err) return NextResponse.json({ error: err }, { status: 409 }); }
  const future = new Date(b.pickup_at).getTime() > Date.now() + 30 * 60e3;
  if (future && !b.accept_terms) return NextResponse.json({ error: "Confirm that the customer accepts: no cancellations, refunds or changes after confirmation" }, { status: 400 });
  { const err = await otpGate(DB, b.otp_id, cust.phone, acc); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
  const n = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
  const advance = n(b.advance);
  const loc = await locationCharge(DB, b.pickup_location, b.dropoff_location);
  const id = uid(), num = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${id.slice(0, 5).toUpperCase()}`;
  const off = (v: number) => Math.round((v * (100 - Math.min(90, Number(bike.discount_pct) || 0))) / 100);
  const deposit = b.deposit !== undefined && b.deposit !== "" ? n(b.deposit) : cust.customer_type === "foreign" ? 30000 : 10000;
  const row = { id, booking_number: num, rental_plan: b.plan || "daily", pickup_at: b.pickup_at, return_at: b.return_at, daily_rate_lkr: off(bike.daily_rate_lkr), weekly_rate_lkr: off(bike.weekly_rate_lkr),
    monthly_rate_lkr: off(bike.monthly_rate_lkr), deposit_lkr: deposit, extra_days: 0, odometer_out: b.odometer_out ? Number(b.odometer_out) : null, odometer_in: null,
    late_fee_lkr: 0, fuel_charge_lkr: 0, damage_charge_lkr: 0, discount_lkr: n(b.discount_lkr), discount_pct: Math.min(100, n(b.discount_pct)), paid_lkr: advance,
    rental_override_lkr: b.rental_override ? n(b.rental_override) : null, location_charge_lkr: loc.charge, pickup_location: loc.pickup, dropoff_location: loc.dropoff,
    helmets_out: b.helmets_out !== undefined && b.helmets_out !== "" ? n(b.helmets_out) : 1, extra_helmet_rate_lkr: b.extra_helmet_rate !== undefined && b.extra_helmet_rate !== "" ? n(b.extra_helmet_rate) : (await getPlanSettings()).helmetRate } as unknown as BookingRow;
  const kms = (await getPlanSettings()).kms; row.plan_km = kms[row.rental_plan as keyof typeof kms] ?? kms.daily;
  await ensurePlanKmColumn(DB); await ensureRateColumns(DB);
  const total = computeInvoice(row).total;
  const fx = await getFx(DB).catch(() => null);
  const status = future ? "approved" : "active";
  const stmts = [
    DB.prepare(`INSERT INTO bookings (id,booking_number,customer_id,model_id,customer_name,customer_phone,customer_nic,customer_type,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,status,odometer_out,paid_lkr,payment_method,idempotency_key,
      unit_plate,started_at,rental_override_lkr,discount_lkr,discount_pct,late_rate_lkr,pickup_location,dropoff_location,location_charge_lkr,helmets_out,extra_helmet_rate_lkr,usd_rate,doc_override_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, num, cust.id, bike.id, cust.full_name, cust.phone, cust.nic || null, cust.customer_type || "local", row.rental_plan, b.pickup_at, b.return_at, total, deposit, status,
      row.odometer_out, advance, b.method || "cash", b.idempotency_key || null, plate, future ? null : new Date().toISOString(), row.rental_override_lkr ?? null, row.discount_lkr, row.discount_pct ?? 0,
      b.late_rate !== undefined && b.late_rate !== "" ? n(b.late_rate) : 3000, loc.pickup, loc.dropoff, loc.charge, row.helmets_out, row.extra_helmet_rate_lkr, fx?.rate ?? null,
      docStatus(cust).count < 3 ? acc?.user ?? "pos" : null),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'bookings',?,?)").bind(acc?.user ?? "pos", future ? "pos_future_booking" : "pos_start", id, JSON.stringify({ total, deposit, override: row.rental_override_lkr, discount_pct: row.discount_pct, discount_lkr: row.discount_lkr, ...(b.otp_id === ADMIN_SKIP ? { otp_skipped: true } : {}) })),
  ];
  stmts.push(stampPlanKm(DB, id, row.plan_km), stampRates(DB, id));
  if (advance) stmts.push(DB.prepare(`INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES (?,?,?,?,'advance',?,'confirmed')`).bind(uid(), id, advance, b.method || "cash", `RCPT-${num}`));
  if (!future && plate) stmts.push(DB.prepare("UPDATE bike_units SET status='rented' WHERE plate_no=?").bind(plate));
  try { await DB.batch(stmts); } catch (e) { return NextResponse.json({ error: String(e).includes("idempotency") ? "This sale was already saved" : "Could not save: " + (e as Error).message }, { status: 409 }); }
  const vars = { name: cust.full_name, bike: bike.name, plate: plate || "", booking: num, amount: advance, balance: total - advance, total, return_date: fmtDate(b.return_at), pickup_date: fmtDate(b.pickup_at), pickup_location: loc.pickup || "our office" };
  if (advance) await autoSms(DB, "advance_received", cust.phone, vars);
  await autoSms(DB, future ? "booking_confirmed" : "rental_started", cust.phone, vars);
  return NextResponse.json({ ok: true, id, booking_number: num, total, balance: total - advance, customer_id: cust.id, status }, { status: 201 });
}

// Late fee by the agreed rule (1h grace, then per 24h). Only the Admin may charge less than this.
const autoLateFee = (row: BookingRow, actual: string) => {
  const over = new Date(actual).getTime() - parseSL(row.return_at).getTime() - 3.6e6;
  return over < 0 ? 0 : (1 + Math.floor(over / 864e5)) * (row.late_rate_lkr ?? 3000);
};

// Hand over a reserved booking / return / extend / take payment on an existing rental
export async function PATCH(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const acc = await getAccess();
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const row = (await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE b.id=?`).bind(b.id).all<BookingRow>()).results[0];
  if (!row) return NextResponse.json({ error: "Rental not found" }, { status: 404 });
  const n = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
  const has = (v: unknown) => v !== undefined && v !== null && v !== "";
  const pay = n(b.amount);
  const upd: Record<string, unknown> = {};
  if (b.action === "start") {
    // Convert a booking into an active rental: link the registered customer, check documents, agree amounts, then start.
    if (!["approved", "pending"].includes(String(row.status))) return NextResponse.json({ error: "Only confirmed bookings can be handed over" }, { status: 400 });
    const cust = (await DB.prepare("SELECT * FROM customers WHERE id=?1 OR (?2 <> '' AND phone=?2) ORDER BY id=?1 DESC LIMIT 1").bind(b.customer_id || (row as Record<string, unknown>).customer_id || "", row.customer_phone || "").all<CustomerRow>()).results[0];
    if (!cust) return NextResponse.json({ error: "Register this customer with their documents first (👤 Register customer), then hand over" }, { status: 400 });
    if (cust.is_banned) return NextResponse.json({ error: `This customer is blacklisted: ${cust.ban_reason || ""}` }, { status: 403 });
    { const err = docGate(cust, b.foreign_override === "1"); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
    const plate = has(b.unit_plate) ? normPlate(b.unit_plate) : row.unit_plate ? normPlate(row.unit_plate) : null;
    const now = new Date().toISOString();
    { const err = await checkAvailability(DB, String(row.model_id), now < row.pickup_at ? now : row.pickup_at, row.return_at, plate, row.id); if (err && plate && err.includes(plate)) return NextResponse.json({ error: err }, { status: 409 }); }
    { const err = await otpGate(DB, b.otp_id, cust.phone, acc); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
    Object.assign(upd, { status: "active", started_at: now, customer_id: cust.id, customer_name: cust.full_name, customer_phone: cust.phone, customer_nic: cust.nic || null, customer_type: cust.customer_type || "local",
      deposit_lkr: has(b.deposit) ? n(b.deposit) : (cust.customer_type === "foreign" ? 30000 : 10000), late_rate_lkr: has(b.late_rate) ? n(b.late_rate) : (row.late_rate_lkr ?? 3000),
      helmets_out: has(b.helmets_out) ? n(b.helmets_out) : 1, extra_helmet_rate_lkr: has(b.extra_helmet_rate) ? n(b.extra_helmet_rate) : (await getPlanSettings()).helmetRate, discount_pct: has(b.discount_pct) ? Math.min(100, n(b.discount_pct)) : (row.discount_pct ?? 0), discount_lkr: has(b.discount_lkr) ? n(b.discount_lkr) : (row.discount_lkr || 0),
      doc_override_by: docStatus(cust).count < 3 ? acc?.user ?? "pos" : null });
    if (has(b.rental_override)) upd.rental_override_lkr = n(b.rental_override) || null;
    if (has(b.odometer_out)) upd.odometer_out = n(b.odometer_out);
    if (plate) upd.unit_plate = plate;
  } else if (b.action === "extend") {
    const days = Math.max(1, Math.min(60, n(b.days) || 1));
    upd.extra_days = (row.extra_days || 0) + days;
    upd.return_at = new Date(parseSL(row.return_at).getTime() + days * 864e5).toISOString();
  } else if (b.action === "return") {
    const rating = n(b.rating);
    if (rating < 1 || rating > 5) return NextResponse.json({ error: "Give the customer a 1–5 star rating to close the rental" }, { status: 400 });
    const oi = b.odometer_in === "" || b.odometer_in == null ? null : n(b.odometer_in);
    if (row.odometer_out == null && b.odometer_out) { upd.odometer_out = n(b.odometer_out); row.odometer_out = n(b.odometer_out); }
    if (b.extra_km !== undefined && b.extra_km !== "") upd.extra_km_manual = n(b.extra_km) || null;
    if (oi != null && row.odometer_out != null && oi < row.odometer_out) return NextResponse.json({ error: `Return odometer must be ≥ ${row.odometer_out}` }, { status: 400 });
    const actual = has(b.actual_return_at) ? toIsoSL(b.actual_return_at) : new Date().toISOString();
    const service = ["wash_oil", "wash_wax", "oil_spray"].includes(b.service_kind) ? "wash_oil" : null;
    Object.assign(upd, { odometer_in: oi, fuel_charge_lkr: n(b.fuel), damage_charge_lkr: n(b.damage), late_fee_lkr: acc?.role === "admin" && !row.late_waived ? n(b.late) : Math.max(n(b.late), autoLateFee(row, actual)), discount_lkr: n(b.discount), actual_return_at: actual,
      service_kind: service, service_charge_lkr: service ? (has(b.service_charge) ? n(b.service_charge) : 1000) : 0,
      helmets_in: has(b.helmets_in) ? n(b.helmets_in) : (row.helmets_out ?? 1), helmet_rate_lkr: has(b.helmet_rate) ? n(b.helmet_rate) : (row.helmet_rate_lkr ?? 4300),
      rating, rating_note: b.rating_note ? String(b.rating_note).slice(0, 300) : null, rated_by: acc?.user ?? "pos" });
  } else if (b.action !== "pay") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  if (pay) upd.paid_lkr = (row.paid_lkr || 0) + pay;
  const next = { ...row, ...upd } as BookingRow;
  const inv = computeInvoice(next);
  if (b.action === "return") upd.status = inv.balance <= 0 ? "completed" : "returned";
  const keys = Object.keys(upd);
  const st = [DB.prepare(`UPDATE bookings SET ${keys.map((k) => `${k}=?`).join(",")}, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(...keys.map((k) => upd[k]), row.id),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'bookings',?,?)").bind(acc?.user ?? "pos", `pos_${b.action}`, row.id, JSON.stringify({ ...upd, ...(b.action === "start" && b.otp_id === ADMIN_SKIP ? { otp_skipped: true } : {}) }))];
  if (pay) st.push(DB.prepare("INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES (?,?,?,?,?,?,'confirmed')").bind(uid(), row.id, pay, b.method || "cash", b.action === "return" ? "balance" : "partial", `RCPT-${row.booking_number}-${Date.now().toString(36)}`));
  if (b.action === "return" && row.unit_plate) st.push(DB.prepare("UPDATE bike_units SET status='inspection', odometer=COALESCE(?,odometer) WHERE plate_no=?").bind(upd.odometer_in ?? null, normPlate(row.unit_plate)));
  if (b.action === "start" && (upd.unit_plate || row.unit_plate)) st.push(DB.prepare("UPDATE bike_units SET status='rented' WHERE plate_no=?").bind(upd.unit_plate || row.unit_plate));
  await DB.batch(st);
  if (b.action === "extend") await resetDueReminders(DB, row.id);
  const vars = { name: row.customer_name, bike: row.model_name, plate: String(upd.unit_plate || row.unit_plate || ""), booking: row.booking_number, amount: pay, balance: inv.balance, total: inv.total, return_date: fmtDate(String(next.return_at)) };
  if (b.action === "start") await autoSms(DB, "rental_started", row.customer_phone, vars);
  if (b.action === "extend") await autoSms(DB, "rental_extended", row.customer_phone, vars);
  if (b.action === "return") await autoSms(DB, "returned_thanks", row.customer_phone, vars);
  else if (pay) await autoSms(DB, "payment_received", row.customer_phone, vars);
  return NextResponse.json({ ok: true, id: row.id, total: inv.total, balance: inv.balance, paid: next.paid_lkr, received: pay, lines: inv.lines, discount: inv.discount, usedKm: inv.usedKm, allowance: inv.allowance, status: upd.status ?? row.status, customer_id: (await DB.prepare("SELECT id FROM customers WHERE (nic=? AND nic IS NOT NULL) OR phone=? LIMIT 1").bind(row.customer_nic, row.customer_phone).all<{ id: string }>()).results[0]?.id ?? null });
}
