import { parseSL, toIsoSL } from "@/lib/time";
import { resetDueReminders } from "@/lib/sms";
import { NextResponse } from "next/server";
import { can, getAccess } from "@/lib/auth/requireAdmin";
import { checkAvailability } from "@/lib/rental";
import { cfEnv, uid } from "@/lib/cf";

const SELECT = `SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr, COALESCE(b.deposit_lkr, m.deposit_lkr) AS deposit_lkr
  FROM bookings b JOIN bike_models m ON m.id=b.model_id`;
const EDITABLE = ["customer_name","customer_phone","customer_email","customer_nic","model_id","rental_plan","pickup_at","return_at","status","extra_days","odometer_out","odometer_in",
  "late_fee_lkr","fuel_charge_lkr","damage_charge_lkr","discount_lkr","paid_lkr","payment_method","notes","deposit_lkr","unit_plate","extra_km_manual","rental_override_lkr","discount_pct","late_rate_lkr","helmets_out","helmets_in","helmet_rate_lkr",
  "service_kind","service_charge_lkr","actual_return_at","location_charge_lkr","pickup_location","dropoff_location","rating"] as const;
const INT = new Set(["extra_km_manual","extra_days","odometer_out","odometer_in","late_fee_lkr","fuel_charge_lkr","damage_charge_lkr","discount_lkr","paid_lkr","deposit_lkr",
  "rental_override_lkr","discount_pct","late_rate_lkr","helmets_out","helmets_in","helmet_rate_lkr","service_charge_lkr","location_charge_lkr","rating"]);
const NULLABLE = new Set(["extra_km_manual","rental_override_lkr","helmets_in","rating"]);

async function guard() {
  if (!(await can("rentals")) && !(await can("pos"))) return { err: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  const { DB } = await cfEnv();
  if (!DB) return { err: NextResponse.json({ error: "Database not bound" }, { status: 503 }) };
  return { DB };
}

export async function GET(req: Request) {
  const g = await guard(); if (g.err) return g.err;
  const id = new URL(req.url).searchParams.get("id");
  const q = id ? g.DB!.prepare(`${SELECT} WHERE b.id=?`).bind(id) : g.DB!.prepare(`${SELECT} ORDER BY b.created_at DESC LIMIT 300`);
  const { results } = await q.all();
  const { results: models } = await g.DB!.prepare("SELECT id,name FROM bike_models ORDER BY name").all();
  return NextResponse.json({ bookings: results, models });
}

function clean(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const k of EDITABLE) if (k in body) {
    const v = body[k];
    if (INT.has(k)) { if (v === "" || v == null) out[k] = k.startsWith("odometer") || NULLABLE.has(k) ? null : 0; else { const n = Number(v); if (!Number.isInteger(n) || n < 0) throw new Error(`${k} must be a whole positive number`); out[k] = n; } }
    else if ((k === "pickup_at" || k === "return_at" || k === "actual_return_at") && v) { const iso = toIsoSL(String(v)); if (!iso) throw new Error(`${k} is not a valid date`); out[k] = iso; }
    else out[k] = v == null ? null : String(v).slice(0, 500);
  }
  if (out.odometer_in != null && out.odometer_out != null && (out.odometer_in as number) < (out.odometer_out as number)) throw new Error("Return odometer cannot be lower than handover odometer");
  return out;
}

export async function PATCH(req: Request) {
  const g = await guard(); if (g.err) return g.err;
  const body = (await req.json()) as Record<string, unknown>;
  let data; try { data = clean(body); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  const keys = Object.keys(data); if (!keys.length) return NextResponse.json({ ok: true });
  const cur = (await g.DB!.prepare("SELECT * FROM bookings WHERE id=?").bind(String(body.id)).all<{ odometer_out: number | null; odometer_in: number | null; return_at: string | null; status: string }>()).results[0];
  if (!cur) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  const acc = await getAccess();
  // Rental amounts, deposits and dates lock at commencement. After that only the Admin may edit the rental / bill (audited).
  if (acc?.role !== "admin" && ["active", "returned", "completed"].includes(cur.status)) return NextResponse.json({ error: "This rental has started — only the Admin can edit rental records and bills" }, { status: 403 });
  if (acc?.role !== "admin" && data.status && ["active", "returned", "completed"].includes(String(data.status))) return NextResponse.json({ error: "Use the POS to hand over or return bikes" }, { status: 403 });
  const before = Object.fromEntries(keys.map((k) => [k, (cur as Record<string, unknown>)[k]]));
  const oo = (data.odometer_out ?? cur.odometer_out) as number | null, oi = (data.odometer_in ?? cur.odometer_in) as number | null;
  if (oo != null && oi != null && oi < oo) return NextResponse.json({ error: "Return odometer cannot be lower than handover odometer" }, { status: 400 });
  await g.DB!.batch([
    g.DB!.prepare(`UPDATE bookings SET ${keys.map((k) => `${k}=?`).join(",")}, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(...keys.map((k) => data[k]), String(body.id)),
    g.DB!.prepare(`INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,?,'bookings',?,?)`).bind(acc?.user ?? "?", ["active", "returned", "completed"].includes(cur.status) ? "edit_bill" : "edit_booking", String(body.id), JSON.stringify({ before, after: data }).slice(0, 4000)),
  ]);
  if (data.return_at && parseSL(String(data.return_at)).getTime() !== parseSL(cur.return_at).getTime()) await resetDueReminders(g.DB!, String(body.id));
  return NextResponse.json({ ok: true });
}

const row0 = (d: Record<string, unknown>) => d.status ?? "approved";
export async function POST(req: Request) {
  const g = await guard(); if (g.err) return g.err;
  const body = (await req.json()) as Record<string, unknown>;
  let data; try { data = clean(body); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  const m = await g.DB!.prepare("SELECT deposit_lkr FROM bike_models WHERE id=?").bind(String(data.model_id)).all<{ deposit_lkr: number }>();
  if (!m.results[0] || !data.pickup_at || !data.return_at) return NextResponse.json({ error: "Bike, pickup and return are required" }, { status: 400 });
  if (["approved", "active"].includes(String(row0(data)))) { const err = await checkAvailability(g.DB!, String(data.model_id), String(data.pickup_at), String(data.return_at), data.unit_plate as string); if (err) return NextResponse.json({ error: err }, { status: 409 }); }
  const id = uid(), num = `BK-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${id.slice(0, 5).toUpperCase()}`;
  const row = { rental_plan: "daily", status: "approved", deposit_lkr: m.results[0].deposit_lkr, ...data };
  const keys = Object.keys(row);
  await g.DB!.prepare(`INSERT INTO bookings (id,booking_number,estimated_rental_lkr,${keys.join(",")}) VALUES (?,?,0,${keys.map(() => "?").join(",")})`)
    .bind(id, num, ...keys.map((k) => (row as Record<string, unknown>)[k])).run();
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

// Admin only: delete a rental record (audited). Completed records cannot be deleted by anyone else.
export async function DELETE(req: Request) {
  const acc = await getAccess();
  if (acc?.role !== "admin") return NextResponse.json({ error: "Only the Admin can delete rental records" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const b = (await DB.prepare("SELECT * FROM bookings WHERE id=?").bind(id).all()).results[0];
  if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await DB.batch([DB.prepare("DELETE FROM payments WHERE booking_id=?").bind(id), DB.prepare("DELETE FROM bookings WHERE id=?").bind(id),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES (?,'delete_booking','bookings',?,?)").bind(acc.user, id, JSON.stringify(b).slice(0, 4000))]);
  return NextResponse.json({ ok: true });
}
