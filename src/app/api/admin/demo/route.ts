import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
const DEMO_TABLES = ["part_sales", "payments", "bookings", "customers", "expenses", "job_cards", "spare_parts", "staff", "sms_logs"];

// POST = load fictional demo data (is_demo=1). DELETE = remove ONLY is_demo=1 rows; real data is never touched.
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const d = (o: number) => new Date(Date.now() + o * 864e5).toISOString();
  const day = (o: number) => d(o).slice(0, 10);
  const people = [["Kasun Perera (Demo)", "200012345678", "0771111111"], ["Nimali Silva (Demo)", "199845678901", "0712222222"], ["Tom Baker (Demo)", "N1234567", "0763333333"]];
  const s = [];
  for (const [n, nic, ph] of people) s.push(DB.prepare(`INSERT INTO customers (id,full_name,nic,phone,whatsapp,is_demo) VALUES (?,?,?,?,?,1)`).bind(uid(), n, nic, ph, ph));
  const bk = [[0, "11111111-1111-1111-1111-111111111102", "daily", -1, 2, "active", 1200, null, 2300, 0], [1, "11111111-1111-1111-1111-111111111107", "weekly", -9, -2, "returned", 5400, 6350, 10000, 0],
    [2, "11111111-1111-1111-1111-111111111105", "daily", 1, 3, "approved", null, null, 0, 0], [0, "11111111-1111-1111-1111-111111111101", "monthly", -40, -10, "completed", 300, 3100, 32000, 0]] as const;
  for (const [p, m, plan, a, b, st, oo, oi, paid] of bk) {
    const id = uid();
    s.push(DB.prepare(`INSERT INTO bookings (id,booking_number,model_id,customer_name,customer_phone,customer_nic,rental_plan,pickup_at,return_at,estimated_rental_lkr,deposit_lkr,status,odometer_out,odometer_in,paid_lkr,payment_method,is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,0,10000,?,?,?,?,'cash',1)`).bind(id, `DEMO-${id.slice(0, 5).toUpperCase()}`, m, people[p][0], people[p][2], people[p][1], plan, d(a), d(b), st, oo, oi, paid));
    if (paid) s.push(DB.prepare(`INSERT INTO payments (id,booking_id,amount_lkr,method,kind,reference,status,is_demo) VALUES (?,?,?,'cash','advance',?,'confirmed',1)`).bind(uid(), id, paid, `DEMO-RCPT-${id.slice(0, 6)}`));
  }
  for (const [c, desc, amt, st] of [["fuel", "Fuel for test rides", 2500, "approved"], ["repairs", "Brake pad replacement", 4800, "pending"], ["rent", "Shop rent December", 45000, "approved"]] as const)
    s.push(DB.prepare(`INSERT INTO expenses (id,expense_date,category,description,amount_lkr,status,is_demo) VALUES (?,?,?,?,?,?,1)`).bind(uid(), day(-3), c, desc, amt, st));
  s.push(DB.prepare(`INSERT INTO job_cards (id,job_date,bike,odometer,work,parts_cost_lkr,labour_lkr,garage,next_service_km,next_service_date,status,is_demo) VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    .bind(uid(), day(-5), "Yamaha FZ V2 (unit 2)", 6350, "Oil change + chain adjust", 3200, 1500, "Maharagama Motors", 9350, day(85), "done"));
  for (const [sku, n, q, c] of [["DEMO-OIL-1L", "Engine oil 1L", 12, 1850], ["DEMO-BRK-PAD", "Brake pads (Dio)", 1, 1400], ["DEMO-SPARK", "Spark plug", 8, 650]] as const)
    s.push(DB.prepare(`INSERT INTO spare_parts (id,sku,name,qty,unit_cost_lkr,sell_price_lkr,reorder_level,is_demo) VALUES (?,?,?,?,?,?,2,1)`).bind(uid(), sku, n, q, c, Math.round(c * 1.3)));
  s.push(DB.prepare(`INSERT INTO staff (id,full_name,role,phone,is_demo) VALUES (?,?,?,?,1)`).bind(uid(), "Demo Employee", "employee", "0774444444"));
  s.push(DB.prepare(`INSERT INTO sms_logs (id,phone,template,message,status,is_demo) VALUES (?,?,?,?,?,1)`).bind(uid(), "0771111111", "booking_confirmation", "Your booking is confirmed. (demo)", "simulated"));
  try { await DB.batch(s); } catch (e) { return NextResponse.json({ error: "Demo data already loaded? " + (e as Error).message }, { status: 409 }); }
  return NextResponse.json({ ok: true });
}
export async function DELETE() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  await DB.batch([
    DB.prepare(`DELETE FROM payments WHERE is_demo=1 OR booking_id IN (SELECT id FROM bookings WHERE is_demo=1)`),
    ...DEMO_TABLES.filter((t) => t !== "payments").map((t) => DB.prepare(`DELETE FROM ${t} WHERE is_demo=1`)),
    DB.prepare(`INSERT INTO audit_logs (actor,action,entity) VALUES ('admin','clear_demo_data','all')`),
  ]);
  return NextResponse.json({ ok: true });
}
