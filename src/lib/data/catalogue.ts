import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import { cfEnv } from "@/lib/cf";
import type { PublicBikeModel } from "@/types/database";

// Single source of truth: D1 bike_models (Website, ERP, POS, Portal). Falls back to seed list locally.
export async function getPublicCatalogue(): Promise<PublicBikeModel[]> {
  const { DB } = await cfEnv();
  if (!DB) return APPROVED_BIKE_CATALOGUE;
  try {
    const { results } = await DB.prepare(
      `SELECT m.*, m.available_quantity - COALESCE((SELECT COUNT(*) FROM bookings b WHERE b.model_id=m.id AND b.status IN ('approved','active')),0) AS live_available
       FROM bike_models m WHERE is_active=1 ORDER BY daily_rate_lkr`).all<Record<string, unknown>>();
    if (!results.length) return APPROVED_BIKE_CATALOGUE;
    return results.map((r) => ({ ...r, available_quantity: Math.max(0, Number(r.live_available)), is_featured: !!r.is_featured, is_active: !!r.is_active,
      specs: r.specs ? JSON.parse(String(r.specs)) : {} })) as unknown as PublicBikeModel[];
  } catch { return APPROVED_BIKE_CATALOGUE; }
}
export async function getPublicBikeBySlug(slug: string): Promise<PublicBikeModel | null> {
  return (await getPublicCatalogue()).find((b) => b.slug === slug) ?? null;
}
