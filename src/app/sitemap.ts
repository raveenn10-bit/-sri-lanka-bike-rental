import type { MetadataRoute } from "next";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { SITE_URL } from "@/lib/seo";
import { AREA_PAGES, GUIDES } from "@/lib/seo-content";
import { CONTENT_UPDATED } from "@/lib/constants/business";
export const revalidate = 3600;

type Freq = "daily" | "weekly" | "monthly" | "yearly";
// lastModified reflects real content changes: CONTENT_UPDATED for policy text, guide dates, and each bike's own updated_at.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const bikes = await getPublicCatalogue();
  const day = (v: unknown) => { const d = new Date(String(v || "").replace(" ", "T")); return Number.isNaN(d.getTime()) ? new Date(CONTENT_UPDATED) : d; };
  const content = new Date(CONTENT_UPDATED);
  const catalogue = new Date(Math.max(content.getTime(), ...bikes.map((b) => day((b as { updated_at?: string }).updated_at).getTime())));
  const page = (path: string, priority: number, changeFrequency: Freq, lastModified = content) => ({ url: `${SITE_URL}${path}`, lastModified, changeFrequency, priority });
  return [
    page("", 1, "weekly", catalogue), page("/bikes", 0.9, "weekly", catalogue), page("/booking", 0.8, "monthly"),
    page("/bike-rental", 0.8, "monthly"), ...AREA_PAGES.map((a) => page(`/bike-rental/${a.slug}`, 0.85, "monthly", catalogue)),
    page("/guides", 0.7, "monthly"), ...GUIDES.map((g) => page(`/guides/${g.slug}`, 0.7, "monthly", new Date(g.updated))),
    page("/how-to-rent", 0.8, "monthly"), page("/faq", 0.8, "monthly"), page("/contact", 0.8, "monthly"), page("/payment-info", 0.6, "monthly"),
    page("/about", 0.6, "yearly"), page("/terms", 0.4, "yearly"), page("/privacy", 0.3, "yearly"),
    ...bikes.map((b) => ({ ...page(`/bikes/${b.slug}`, 0.8, "weekly", day((b as { updated_at?: string }).updated_at)), images: [`${SITE_URL}${b.image_url}`] })),
  ];
}
