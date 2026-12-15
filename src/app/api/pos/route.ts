import { parseSL, toIsoSL } from "@/lib/time";
import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { cfEnv, uid } from "@/lib/cf";
import { autoSms, resetDueReminders } from "@/lib/sms";
import { consumeOtp } from "@/lib/otp";

const fmtDate = (s: string) => parseSL(s).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

export async function GET(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const q = new URL(req.url).searchParams.get("lookup");
  const { DB } = await cfEnv();
  if (new URL(req.url).searchParams.get("active") && DB) {
    const { results } = await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id
      WHERE b.status IN ('active','approved','returned') ORDER BY b.return_at`).all();
    return NextResponse.json({ rentals: results });
  }
  if (q && DB) {
    const { results } = await DB.prepare("SELECT * FROM customers WHERE nic=? OR phone=? LIMIT 1").bind(q.trim(), q.trim()).all();
    return NextResponse.json({ customer: results[0] ?? null });
  }
  return NextResponse.json({ bikes: await getPublicCatalogue() });
}

export async function POST(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  if (!b.full_name || !b.phone || !b.model_id || !b.pickup_at || !b.return_at) return NextResponse.json({ error: "Customer name, phone, bike and dates are required" }, { status: 400 });
  b.pickup_at = toIsoSL(b.pickup_at); b.return_at = toIsoSL(b.return_at);
  if (Number.isNaN(Date.parse(b.pickup_at)) || Number.isNaN(Date.parse(b.return_at))) return NextResponse.json({ error: "Invalid pickup/return date" }, { status: 400 });
  if (new Date(b.return_at) <= new Date(b.pickup_at)) return NextResponse.json({ error: "Return must be after pickup" }, { status: 400 });
  const bike = (await getPublicCatalogue()).find((m) => m.id === b.model_id);
  if (!bike || bike.available_quantity <= 0) return NextResponse.json({ error: "This bike is not available right now" }, { status: 409 });
  { const err = await consumeOtp(DB, b.otp_id, b.phone); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
  const advance = Math.max(0, Math.round(Number(b.advance) || 0));
  const id = uid(), num = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${id.slice(0, 5).toUpperCase()}`;
  const row = { id, booking_number: num, rental_plan: b.plan || "daily", pickup_at: b.pickup_at, return_at: b.return_at, daily_rate_lkr: bike.daily_rate_lkr, weekly_rate_lkr: bike.weekly_rate_lkr,
    monthly_rate_lkr: bike.monthly_rate_lkr, deposit_lkr: bike.deposit_lkr, extra_days: 0, odometer_out: b.odometer_out ? Number(b.odometer_out) : null, odometer_in: null,
    late_fee_lkr: 0, fuel_charge_lkr: 0, damage_charge_lkr: 0, discount_lkr: 0, paid_lkr: advance } as unknown as BookingRow;
  const total = computeInvoice(row).total;
  const stmts = [
    b.nic
      ? DB.prepare(`INSERT INTO customers (id,full_name,nic,phone,whatsapp) VALUES (?,?,?,?,?) ON CONFLICT(nic) DO UPDATE SET full_name=excluded.full_name, phone=excluded.phone`).bind(uid(), b.full_name, b.nic, b.phone, b.phone)
      : DB.prepare(`INSERT INTO customers (id,full_name,phone,whatsapp) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM customers WHERE phone=?)`).bind(uid(), b.full_name, b.phone, b.phone, b.phone),
    DB.prepare(`INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,customer_nic,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,status,odometer_out,paid_lkr,payment_method,idempotency_key)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,'active',?,?,?,?)`).bind(id, num, bike.id, b.full_name, b.phone, b.nic || null, row.rental_plan, b.pickup_at, b.return_at, total, bike.deposit_lkr, row.odometer_out, advance, b.method || "cash", b.idempotency_key || null),
  ];
  if (advance) stmts.push(DB.prepare(`INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES (?,?,?,?,'advance',?,'confirmed')`).bind(uid(), id, advance, b.method || "cash", `RCPT-${num}`));
  try { await DB.batch(stmts); } catch (e) { return NextResponse.json({ error: String(e).includes("idempotency") ? "This sale was already saved" : "Could not save: " + (e as Error).message }, { status: 409 }); }
  const vars = { name: b.full_name, bike: bike.name, plate: String(b.unit_plate || "").toUpperCase(), booking: num, amount: advance, balance: total - advance, total, return_date: fmtDate(b.return_at) };
  const cust = (await DB.prepare("SELECT id FROM customers WHERE (nic=? AND nic IS NOT NULL) OR phone=? LIMIT 1").bind(b.nic || null, b.phone).all<{ id: string }>()).results[0];
  if (b.unit_plate) await DB.prepare("UPDATE bookings SET unit_plate=? WHERE id=?").bind(String(b.unit_plate).toUpperCase(), id).run();
  if (advance) await autoSms(DB, "advance_received", b.phone, vars);
  await autoSms(DB, "rental_started", b.phone, vars);
  return NextResponse.json({ ok: true, id, booking_number: num, total, balance: total - advance, customer_id: cust?.id ?? null }, { status: 201 });
}

// Return / extend / take payment on an existing rental
export async function PATCH(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const row = (await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE b.id=?`).bind(b.id).all<BookingRow>()).results[0];
  if (!row) return NextResponse.json({ error: "Rental not found" }, { status: 404 });
  const n = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
  const pay = n(b.amount);
  const upd: Record<string, unknown> = {};
  if (b.action === "extend") {
    const days = Math.max(1, Math.min(60, n(b.days) || 1));
    upd.extra_days = (row.extra_days || 0) + days;
    upd.return_at = new Date(parseSL(row.return_at).getTime() + days * 864e5).toISOString();
  } else if (b.action === "return") {
    { const err = await consumeOtp(DB, b.otp_id, row.customer_phone); if (err) return NextResponse.json({ error: err }, { status: 400 }); }
    const oi = b.odometer_in === "" || b.odometer_in == null ? null : n(b.odometer_in);
    if (row.odometer_out == null && b.odometer_out) { upd.odometer_out = n(b.odometer_out); row.odometer_out = n(b.odometer_out); }
    if (b.extra_km !== undefined && b.extra_km !== "") upd.extra_km_manual = n(b.extra_km) || null;
    if (oi != null && row.odometer_out != null && oi < row.odometer_out) return NextResponse.json({ error: `Return odometer must be ≥ ${row.odometer_out}` }, { status: 400 });
    Object.assign(upd, { odometer_in: oi, fuel_charge_lkr: n(b.fuel), damage_charge_lkr: n(b.damage), late_fee_lkr: n(b.late), discount_lkr: n(b.discount) });
  } else if (b.action !== "pay") return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  if (pay) upd.paid_lkr = (row.paid_lkr || 0) + pay;
  const next = { ...row, ...upd } as BookingRow;
  const inv = computeInvoice(next);
  if (b.action === "return") upd.status = inv.balance <= 0 ? "completed" : "returned";
  const keys = Object.keys(upd);
  const st = [DB.prepare(`UPDATE bookings SET ${keys.map((k) => `${k}=?`).join(",")}, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(...keys.map((k) => upd[k]), row.id),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES ('pos',?,'bookings',?,?)").bind(`pos_${b.action}`, row.id, JSON.stringify(upd))];
  if (pay) st.push(DB.prepare("INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status) VALUES (?,?,?,?,?,?,'confirmed')").bind(uid(), row.id, pay, b.method || "cash", b.action === "return" ? "balance" : "partial", `RCPT-${row.booking_number}-${Date.now().toString(36)}`));
  if (b.action === "return" && row.unit_plate) st.push(DB.prepare("UPDATE bike_units SET status='inspection', odometer=COALESCE(?,odometer) WHERE plate_no=?").bind(upd.odometer_in ?? null, row.unit_plate));
  await DB.batch(st);
  if (b.action === "extend") await resetDueReminders(DB, row.id);
  const vars = { name: row.customer_name, bike: row.model_name, plate: row.unit_plate || "", booking: row.booking_number, amount: pay, balance: inv.balance, total: inv.total, return_date: fmtDate(String(next.return_at)) };
  if (b.action === "extend") await autoSms(DB, "rental_extended", row.customer_phone, vars);
  if (b.action === "return") await autoSms(DB, "returned_thanks", row.customer_phone, vars);
  else if (pay) await autoSms(DB, "payment_received", row.customer_phone, vars);
  return NextResponse.json({ ok: true, id: row.id, total: inv.total, balance: inv.balance, paid: next.paid_lkr, received: pay, lines: inv.lines, usedKm: inv.usedKm, allowanceKm: inv.allowanceKm, status: upd.status ?? row.status, customer_id: (await DB.prepare("SELECT id FROM customers WHERE (nic=? AND nic IS NOT NULL) OR phone=? LIMIT 1").bind(row.customer_nic, row.customer_phone).all<{ id: string }>()).results[0]?.id ?? null });
}
