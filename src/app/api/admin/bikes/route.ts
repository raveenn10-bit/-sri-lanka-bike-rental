import { ensureRateColumns } from "@/lib/rates";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "@/lib/auth/session";
import { cfEnv } from "@/lib/cf";
// Admin-only price/deposit/stock update → syncs Website, ERP, POS (all read bike_models).
export async function PATCH(req: Request) {
  if (!(await verifyToken("admin", (await cookies()).get(COOKIE("admin"))?.value))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const b = (await req.json()) as Record<string, unknown>;
  const n = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? v : null);
  const { DB } = await cfEnv();
  if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  await ensureRateColumns(DB);
  await DB.batch([
    DB.prepare(`UPDATE bike_models SET daily_rate_lkr=COALESCE(?,daily_rate_lkr), weekly_rate_lkr=COALESCE(?,weekly_rate_lkr), monthly_rate_lkr=COALESCE(?,monthly_rate_lkr),
      deposit_lkr=COALESCE(?,deposit_lkr), available_quantity=COALESCE(?,available_quantity), updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .bind(n(b.daily_rate_lkr), n(b.weekly_rate_lkr), n(b.monthly_rate_lkr), n(b.deposit_lkr), n(b.available_quantity), String(b.id)),
    DB.prepare(`INSERT INTO audit_logs (actor,action,entity,entity_id,detail) VALUES ('admin','update_price','bike_models',?,?)`).bind(String(b.id), JSON.stringify(b)),
  ]);
  return NextResponse.json({ ok: true });
}
