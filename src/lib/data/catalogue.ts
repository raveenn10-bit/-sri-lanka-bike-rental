import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import { createServerSupabaseClient, isServerSupabaseConfigured } from "@/lib/supabase/server";
import type { PublicBikeModel } from "@/types/database";

export async function getPublicCatalogue(): Promise<PublicBikeModel[]> {
  if (!isServerSupabaseConfigured()) {
    return APPROVED_BIKE_CATALOGUE;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("public_bike_catalogue")
      .select("*")
      .order("daily_rate_lkr", { ascending: true });

    if (error || !data || data.length === 0) {
      return APPROVED_BIKE_CATALOGUE;
    }

    return data as PublicBikeModel[];
  } catch {
    return APPROVED_BIKE_CATALOGUE;
  }
}

export async function getPublicBikeBySlug(slug: string): Promise<PublicBikeModel | null> {
  const list = await getPublicCatalogue();
  return list.find((b) => b.slug === slug) ?? null;
}
