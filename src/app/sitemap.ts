import type { MetadataRoute } from "next";
import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://srilankabikerentals.lk";
  const staticRoutes = ["", "/bikes", "/booking", "/about", "/contact", "/terms", "/privacy"].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.8,
    })
  );

  const bikeRoutes = APPROVED_BIKE_CATALOGUE.map((bike) => ({
    url: `${baseUrl}/bikes/${bike.slug}`,
    lastModified: new Date(),
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...bikeRoutes];
}
