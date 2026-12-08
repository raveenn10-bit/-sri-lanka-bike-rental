import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { cfEnv, uid } from "@/lib/cf";

export async function GET(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const q = new URL(req.url).searchParams.get("lookup");
  const { DB } = await cfEnv();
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
  if (new Date(b.return_at) <= new Date(b.pickup_at)) return NextResponse.json({ error: "Return must be after pickup" }, { status: 400 });
  const bike = (await getPublicCatalogue()).find((m) => m.id === b.model_id);
  if (!bike || bike.available_quantity <= 0) return NextResponse.json({ error: "This bike is not available right now" }, { status: 409 });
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
  return NextResponse.json({ ok: true, id, booking_number: num, total, balance: total - advance }, { status: 201 });
}
