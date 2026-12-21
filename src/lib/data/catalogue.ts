import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import { cfEnv } from "@/lib/cf";
import type { PublicBikeModel } from "@/types/database";

// Single source of truth: D1 bike_models (Website, ERP, POS, Portal). Falls back to seed list locally.
export async function getPublicCatalogue(): Promise<PublicBikeModel[]> {
  const { DB } = await cfEnv();
  if (!DB) return APPROVED_BIKE_CATALOGUE;
  try {
    const { results } = await DB.prepare(
      `SELECT m.*, m.available_quantity - COALESCE((SELECT COUNT(*) FROM bookings b WHERE b.model_id=m.id AND (b.status='active' OR (b.status='approved' AND b.pickup_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now')))),0) AS live_available
       FROM bike_models m WHERE is_active=1 ORDER BY CASE WHEN category='scooter' THEN 0 ELSE 1 END, COALESCE(sort_order,0), daily_rate_lkr`).all<Record<string, unknown>>();
    if (!results.length) return APPROVED_BIKE_CATALOGUE;
    const off = (v: unknown, pct: unknown) => Math.round((Number(v) * (100 - Math.min(90, Number(pct) || 0))) / 100);
    return results.map((r) => ({ ...r, daily_rate_lkr: off(r.daily_rate_lkr, r.discount_pct), weekly_rate_lkr: off(r.weekly_rate_lkr, r.discount_pct),
      monthly_rate_lkr: off(r.monthly_rate_lkr, r.discount_pct), original_daily_lkr: r.daily_rate_lkr, available_quantity: Math.max(0, Number(r.live_available)), is_featured: !!r.is_featured, is_active: !!r.is_active,
      specs: r.specs ? JSON.parse(String(r.specs)) : {} })) as unknown as PublicBikeModel[];
  } catch { return APPROVED_BIKE_CATALOGUE; }
}
export async function getPublicBikeBySlug(slug: string): Promise<PublicBikeModel | null> {
  return (await getPublicCatalogue()).find((b) => b.slug === slug) ?? null;
}
