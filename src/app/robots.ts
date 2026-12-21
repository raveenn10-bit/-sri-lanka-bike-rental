import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
const PRIVATE = ["/admin", "/erp", "/pos", "/login", "/api/", "/customer/"];
// Public assets & data the pages need to render (images, prices in USD, locations) — longer Allow rules win over Disallow /api/
const PUBLIC = ["/", "/api/media/", "/api/fx", "/api/locations", "/_next/"];
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: PUBLIC, disallow: PRIVATE },
      // generative search / AI assistants (GEO)
      { userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "Bingbot", "anthropic-ai", "Perplexity-User", "Meta-ExternalAgent", "Amazonbot", "DuckAssistBot", "MistralAI-User", "CCBot"], allow: PUBLIC, disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
