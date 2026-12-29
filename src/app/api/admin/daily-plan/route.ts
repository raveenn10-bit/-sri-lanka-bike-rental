import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { getDailyPlan, todaySL } from "@/lib/dailyPlan";

export const dynamic = "force-dynamic";

export async function GET() {
  if ((await getAccess())?.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  return NextResponse.json(await getDailyPlan());
}

export async function POST(req: Request) {
  const a = await getAccess();
  if (a?.role !== "admin") return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as { off?: boolean; until?: string };
  const off = b.off === true;
  const until = off ? String(b.until || "") : "";
  if (until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until <= todaySL())) return NextResponse.json({ error: "Choose a date after today" }, { status: 400 });
  const value = JSON.stringify({ off, until });
  await DB.batch([
    DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES ('plan.daily','plan.daily',?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value").bind(value),
    DB.prepare("INSERT INTO audit_logs (actor,action,entity,detail) VALUES (?,?,'settings',?)").bind(a.user, off ? "daily_plan_off" : "daily_plan_on", value),
  ]);
  return NextResponse.json(await getDailyPlan());
}
