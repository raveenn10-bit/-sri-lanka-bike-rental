import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { normPlate } from "@/lib/rental";

// Where every bike is right now: total per model, bikes out (plate, customer, due), bookings ahead, free, and known number plates.
export async function GET() {
  const a = await getAccess();
  if (!a) return NextResponse.json({ error: "Your login has expired — please sign in again" }, { status: 401 });
  if (a.role !== "admin" && !["pos", "fleet", "rentals"].some((p) => a.perms.includes(p))) return NextResponse.json({ error: "No access to the fleet" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  type B = { id: string; model_id: string; booking_number: string; customer_name: string; unit_plate: string | null; status: string; pickup_at: string; return_at: string };
  const [m, b, u, past] = await Promise.all([
    DB.prepare(`SELECT id, name, image_url, available_quantity AS total FROM bike_models WHERE is_active=1 ORDER BY CASE WHEN category='scooter' THEN 0 ELSE 1 END, COALESCE(sort_order,0), daily_rate_lkr`).all<{ id: string; name: string; image_url: string; total: number }>(),
    DB.prepare(`SELECT id, model_id, booking_number, customer_name, unit_plate, status, pickup_at, return_at FROM bookings WHERE status='active' OR (status='approved' AND return_at > ?) ORDER BY pickup_at`).bind(new Date().toISOString()).all<B>(),
    DB.prepare(`SELECT plate_no, model_id, status FROM bike_units ORDER BY plate_no`).all<{ plate_no: string; model_id: string | null; status: string | null }>(),
    DB.prepare(`SELECT unit_plate p, model_id FROM bookings WHERE status IN ('returned','completed') AND COALESCE(unit_plate,'') <> '' ORDER BY COALESCE(actual_return_at, return_at) DESC`).all<{ p: string; model_id: string }>(),
  ]);
  const now = Date.now(); const out = new Set(b.results.filter((x) => x.status === "active" && x.unit_plate).map((x) => normPlate(x.unit_plate!)));
  const units = u.results.map((x) => { const plate = normPlate(x.plate_no); return { plate, model_id: x.model_id, status: out.has(plate) ? "out" : x.status === "maintenance" || x.status === "blocked" ? x.status : "in" }; });
  // Bikes that came back from a rental are "in" too, even when nobody added them to the number plate list
  const known = new Set([...units.map((x) => x.plate), ...out]);
  for (const x of past.results) { const plate = normPlate(x.p); if (!known.has(plate)) { known.add(plate); units.push({ plate, model_id: x.model_id, status: "in" }); } }
  const models = m.results.map((x) => {
    const mine = b.results.filter((r) => r.model_id === x.id).map((r) => ({ ...r, unit_plate: r.unit_plate ? normPlate(r.unit_plate) : "" }));
    const active = mine.filter((r) => r.status === "active"), booked = mine.filter((r) => r.status === "approved");
    const held = booked.filter((r) => Date.parse(r.pickup_at) <= now).length;
    return { ...x, total: Number(x.total) || 0, out: active, booked, free: Math.max(0, (Number(x.total) || 0) - active.length - held), units: units.filter((k) => k.model_id === x.id) };
  });
  return NextResponse.json({ models, unassigned: units.filter((k) => !k.model_id || !models.some((x) => x.id === k.model_id)), admin: a.role === "admin", canAdd: a.role === "admin" || a.perms.includes("fleet") }, { headers: { "Cache-Control": "no-store" } });
}
