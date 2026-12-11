import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://srilankabikerentals.lk";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/bikes", "/booking", "/about", "/contact", "/terms", "/privacy"],
        disallow: ["/admin", "/pos", "/login", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
