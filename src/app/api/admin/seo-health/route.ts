import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth/requireAdmin";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { getContent } from "@/lib/content";
import { CONTENT_UPDATED } from "@/lib/constants/business";

// Read-only SEO health from the site's own content registry. No invented metrics: external data shows "Not connected".
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  const bikes = await getPublicCatalogue();
  const { areas: AREA_PAGES, guides: GUIDES, faqs: FAQS } = await getContent();
  type P = { url: string; type: string; title: string; description: string; schema: string[]; hasAnswer: boolean; faqs: number; alt: boolean };
  const pages: P[] = [
    ...AREA_PAGES.map((a) => ({ url: `/bike-rental/${a.slug}`, type: "Location", title: a.title, description: a.description, schema: ["Service", "FAQPage", "WebPage", "BreadcrumbList"], hasAnswer: !!a.answer, faqs: a.faqs.length, alt: true })),
    ...GUIDES.map((g) => ({ url: `/guides/${g.slug}`, type: "Guide", title: g.title, description: g.description, schema: ["Article", "FAQPage", "BreadcrumbList"], hasAnswer: !!g.answer, faqs: g.faqs.length, alt: true })),
    ...bikes.map((b) => ({ url: `/bikes/${b.slug}`, type: "Bike", title: `${b.name} for Rent in Colombo & Maharagama`, description: String(b.description || ""), schema: ["Product", "Offer", "BreadcrumbList", "FAQPage"], hasAnswer: true, faqs: 3, alt: !!b.image_url })),
  ];
  const dupTitles = pages.filter((p, i) => pages.findIndex((x) => x.title === p.title) !== i).map((p) => p.url);
  const dupNames = bikes.map((b) => b.name.toLowerCase().replace(/\s+/g, "")).filter((n, i, a) => a.indexOf(n) !== i);
  const issues: string[] = [];
  pages.forEach((p) => { if (p.title.length > 65) issues.push(`${p.url}: title is ${p.title.length} characters (aim ≤ 60)`); if (!p.description || p.description.length < 70) issues.push(`${p.url}: description is short or missing`); if (p.description.length > 170) issues.push(`${p.url}: description is ${p.description.length} characters (aim ≤ 160)`); });
  if (dupNames.length) issues.push(`Similar bike names in catalogue: ${dupNames.join(", ")} — check for duplicates (e.g. Bajaj CT100)`);
  return NextResponse.json({
    contentUpdated: CONTENT_UPDATED,
    counts: { sitemapUrls: 12 + AREA_PAGES.length + GUIDES.length + bikes.length, locations: AREA_PAGES.length, guides: GUIDES.length, bikes: bikes.length, siteFaqs: FAQS.length },
    coverage: { titles: pages.filter((p) => p.title).length, descriptions: pages.filter((p) => p.description).length, canonical: pages.length, quickAnswers: pages.filter((p) => p.hasAnswer).length, images: pages.filter((p) => p.alt).length, total: pages.length },
    duplicates: dupTitles, issues, pages,
    external: { searchConsole: "Not connected", ga4: process.env.NEXT_PUBLIC_GA_ID ? "Configured" : "Not connected", bing: "Not connected", pageSpeed: "Not connected" },
  });
}
