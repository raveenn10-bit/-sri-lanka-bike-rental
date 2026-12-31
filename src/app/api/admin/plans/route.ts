import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { getPlanSettings, todaySL } from "@/lib/plans";
import { ALL_PLANS } from "@/lib/planInfo";
import type { RentalPlan } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET() {
  if ((await getAccess())?.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  return NextResponse.json(await getPlanSettings());
}

export async function POST(req: Request) {
  const a = await getAccess();
  if (a?.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as { plan?: RentalPlan; off?: boolean; until?: string; helmetRate?: number | string; km?: number | string };
  let key: string, value: string;
  if (b.helmetRate !== undefined) {
    const n = Number(b.helmetRate);
    if (b.helmetRate === "" || !Number.isInteger(n) || n < 0 || n > 100000) return NextResponse.json({ error: "Enter a valid amount" }, { status: 400 });
    key = "helmet.extra_rate"; value = String(n);
  } else if (b.km !== undefined) { // km included in a plan; 0 = unlimited
    const n = Number(b.km);
    if (!b.plan || !ALL_PLANS.includes(b.plan)) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
    if (b.km === "" || !Number.isInteger(n) || n < 0 || n > 100000) return NextResponse.json({ error: "Enter a valid number of km" }, { status: 400 });
    key = `km.${b.plan}`; value = String(n);
  } else {
    if (!b.plan || !ALL_PLANS.includes(b.plan)) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
    const off = b.off === true;
    const until = off ? String(b.until || "") : "";
    if (until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until <= todaySL())) return NextResponse.json({ error: "Choose a date after today" }, { status: 400 });
    key = `plan.${b.plan}`; value = JSON.stringify({ off, until });
  }
  await DB.batch([
    DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES (?,?,?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value").bind(key, key, value),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,detail) VALUES (?,'update_plan_settings','settings',?)").bind(a.user, `${key}=${value}`),
  ]);
  return NextResponse.json(await getPlanSettings());
}
