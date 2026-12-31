import { getContent } from "@/lib/content";
import { rateOf } from "@/lib/planInfo";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AREA_PAGES } from "@/lib/seo-content";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { JsonLd, SITE_URL } from "@/lib/seo";
import { QuickAnswer, FaqList, PriceTable, BookCta, FindUs } from "@/components/public/SeoBlocks";
import { RentalRequirements } from "@/components/public/RentalRequirements";
import { FxNote } from "@/components/public/Usd";

export const revalidate = 3600;
export function generateStaticParams() { return AREA_PAGES.map((a) => ({ area: a.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ area: string }> }): Promise<Metadata> {
  const { area } = await params; const { areas } = await getContent(); const a = areas.find((x) => x.slug === area); if (!a) return {};
  return { title: { absolute: a.title }, description: a.description, alternates: { canonical: `/bike-rental/${a.slug}` },
    openGraph: { title: a.title, description: a.description, url: `/bike-rental/${a.slug}`, images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: a.h1 }] } };
}

export default async function AreaPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params; const { areas, guides: GUIDES, plans } = await getContent(); const a = areas.find((x) => x.slug === area); if (!a) notFound();
  const bikes = await getPublicCatalogue();
  const url = `${SITE_URL}/bike-rental/${a.slug}`;
  const min = bikes.length ? Math.min(...bikes.map((b) => rateOf(b, plans[0] ?? "daily"))) : 2000;
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Service", "@id": `${url}#service`, name: a.h1, serviceType: "Scooter and motorcycle rental", url, description: a.answer,
      provider: { "@id": `${SITE_URL}/#business` }, areaServed: { "@type": "Place", name: `${a.name}, Sri Lanka` },
      offers: { "@type": "AggregateOffer", priceCurrency: "LKR", lowPrice: min, highPrice: bikes.length ? Math.max(...bikes.map((b) => rateOf(b, plans[plans.length - 1] ?? "monthly"))) : undefined, offerCount: bikes.length } },
    { "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: a.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@type": "WebPage", "@id": url, url, name: a.title, description: a.description, inLanguage: "en-LK", isPartOf: { "@id": `${SITE_URL}/#website` }, about: { "@id": `${url}#service` },
      speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".quick-answer"] }, dateModified: "2026-12-21" },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_URL }, { "@type": "ListItem", position: 2, name: "Bike rental areas", item: `${SITE_URL}/bike-rental` }, { "@type": "ListItem", position: 3, name: a.name, item: url }] },
  ] };
  const near = AREA_PAGES.filter((x) => a.nearby.includes(x.slug));
  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <JsonLd data={ld} />
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500"><Link href="/" className="hover:text-brand-red">Home</Link> › <Link href="/bike-rental" className="hover:text-brand-red">Bike rental areas</Link> › {a.name}</nav>
      <h1 className="mt-2 text-3xl font-extrabold text-brand-charcoal sm:text-4xl">{a.h1}</h1>
      <QuickAnswer>{a.answer}</QuickAnswer>
      {a.delivery && <p className="mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-800">🚚 {a.delivery}</p>}
      <div className="mt-6 space-y-4 text-slate-700">{a.body.map((p) => <p key={p}>{p}</p>)}</div>
      <h2 className="mt-10 text-2xl font-extrabold text-brand-charcoal">Scooter & motorbike prices for {a.name}</h2>
      <PriceTable bikes={bikes} place={a.name} />
      <FxNote className="mt-2" />
      <h2 className="mt-10 text-2xl font-extrabold text-brand-charcoal">Pickup point & directions</h2>
      <FindUs />
      <p className="mt-2 text-sm text-slate-600">{a.delivery ?? `Collect and return your bike at our Pannipitiya office (free). Pickup and drop-off are also available at Katunayake and Dikwella for LKR 5,000 each way.`}</p>
      <h2 className="mt-10 text-2xl font-extrabold text-brand-charcoal">Documents & deposit</h2>
      <div className="mt-4"><RentalRequirements /></div>
      <h2 className="mt-10 text-2xl font-extrabold text-brand-charcoal">{a.name} bike rental FAQ</h2>
      <FaqList faqs={a.faqs} />
      <BookCta text={`Book a bike for ${a.name}`} wa={`Hello Sri Lanka Bike Rentals, I would like to rent a bike for ${a.name}.`} />
      {near.length > 0 && <><h2 className="mt-10 text-lg font-extrabold text-brand-charcoal">Bike rental in nearby areas</h2>
        <div className="mt-3 flex flex-wrap gap-2">{near.map((n) => <Link key={n.slug} href={`/bike-rental/${n.slug}`} className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:border-brand-red hover:text-brand-red">Bike rental {n.name}</Link>)}</div></>}
      <h2 className="mt-8 text-lg font-extrabold text-brand-charcoal">Helpful guides</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{GUIDES.map((g) => <li key={g.slug}><Link href={`/guides/${g.slug}`} className="text-brand-red hover:underline">{g.title}</Link></li>)}</ul>
    </article>
  );
}
