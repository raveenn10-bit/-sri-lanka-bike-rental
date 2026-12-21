import type { MetadataRoute } from "next";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { SITE_URL } from "@/lib/seo";
import { AREA_PAGES, GUIDES } from "@/lib/seo-content";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: [string, number, "daily" | "weekly" | "monthly"][] = [["", 1, "daily"], ["/bikes", 0.9, "daily"], ["/booking", 0.9, "weekly"], ["/how-to-rent", 0.8, "monthly"], ["/faq", 0.8, "monthly"],
    ["/payment-info", 0.6, "monthly"], ["/about", 0.6, "monthly"], ["/contact", 0.8, "monthly"], ["/terms", 0.4, "monthly"], ["/privacy", 0.3, "monthly"], ["/bike-rental", 0.8, "weekly"], ["/guides", 0.7, "weekly"],
    ...AREA_PAGES.map((a) => [`/bike-rental/${a.slug}`, 0.85, "weekly"] as [string, number, "weekly"]), ...GUIDES.map((g) => [`/guides/${g.slug}`, 0.7, "monthly"] as [string, number, "monthly"])];
  const bikes = await getPublicCatalogue();
  return [...pages.map(([p, priority, changeFrequency]) => ({ url: `${SITE_URL}${p}`, lastModified: new Date(), changeFrequency, priority })),
    ...bikes.map((b) => ({ url: `${SITE_URL}/bikes/${b.slug}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8, images: [`${SITE_URL}${b.image_url}`] }))];
}
