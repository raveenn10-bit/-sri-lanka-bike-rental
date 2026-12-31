import { getContent } from "@/lib/content";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GUIDES, AREA_PAGES } from "@/lib/seo-content";
import { JsonLd, SITE_URL } from "@/lib/seo";
import { QuickAnswer, FaqList, BookCta, PriceTable } from "@/components/public/SeoBlocks";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { FxNote } from "@/components/public/Usd";
import { BUSINESS_INFO } from "@/lib/constants/business";

export const revalidate = 86400;
export function generateStaticParams() { return GUIDES.map((g) => ({ slug: g.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const { guides } = await getContent(); const g = guides.find((x) => x.slug === slug); if (!g) return {};
  return { title: { absolute: g.title }, description: g.description, alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: "article", title: g.title, description: g.description, url: `/guides/${g.slug}`, modifiedTime: g.updated, images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: g.h1 }] } };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const { guides } = await getContent(); const g = guides.find((x) => x.slug === slug); if (!g) notFound();
  const url = `${SITE_URL}/guides/${g.slug}`;
  const ld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", "@id": `${url}#article`, headline: g.h1, description: g.description, url, inLanguage: "en-LK", datePublished: g.updated, dateModified: g.updated,
      image: `${SITE_URL}/images/og-image.jpg`, author: { "@type": "Organization", name: BUSINESS_INFO.name, url: SITE_URL }, publisher: { "@id": `${SITE_URL}/#business` },
      mainEntityOfPage: url, speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".quick-answer"] }, about: ["Motorbike rental", "Sri Lanka travel"], ...(g.sources ? { citation: g.sources.map((s) => s.url) } : {}) },
    { "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: g.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_URL }, { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` }, { "@type": "ListItem", position: 3, name: g.h1, item: url }] },
  ] };
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <JsonLd data={ld} />
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500"><Link href="/" className="hover:text-brand-red">Home</Link> › <Link href="/guides" className="hover:text-brand-red">Guides</Link></nav>
      <h1 className="mt-2 text-3xl font-extrabold leading-tight text-brand-charcoal sm:text-4xl">{g.h1}</h1>
      <p className="mt-2 text-xs text-slate-500">By {BUSINESS_INFO.name} · Updated <time dateTime={g.updated}>{new Date(g.updated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time></p>
      <QuickAnswer>{g.answer}</QuickAnswer>
      <nav className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm" aria-label="Contents"><p className="font-bold">In this guide</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">{g.sections.map((s) => <li key={s.h}><a href={`#${s.h.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`} className="text-brand-red hover:underline">{s.h}</a></li>)}</ol></nav>
      {g.sections.map((s) => (
        <section key={s.h} id={s.h.toLowerCase().replace(/[^a-z0-9]+/g, "-")} className="mt-8">
          <h2 className="text-2xl font-extrabold text-brand-charcoal">{s.h}</h2>
          {s.p.map((p) => <p key={p} className="mt-3 leading-relaxed text-slate-700">{p}</p>)}
        </section>))}
      {g.priceTable && <section className="mt-8"><h2 className="text-2xl font-extrabold text-brand-charcoal">Current rental prices (LKR)</h2><PriceTable bikes={await getPublicCatalogue()} place="Sri Lanka" /><FxNote className="mt-2" /></section>}
      <h2 className="mt-10 text-2xl font-extrabold text-brand-charcoal">Frequently asked questions</h2>
      <FaqList faqs={g.faqs} />
      {g.sources && <div className="mt-6 text-xs text-slate-500"><p className="font-bold">Sources</p><ul className="mt-1 list-disc pl-5">{g.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{s.name}</a></li>)}</ul></div>}
      <BookCta />
      <h2 className="mt-10 text-lg font-extrabold text-brand-charcoal">Rent a bike near you</h2>
      <div className="mt-3 flex flex-wrap gap-2">{AREA_PAGES.map((a) => <Link key={a.slug} href={`/bike-rental/${a.slug}`} className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:border-brand-red hover:text-brand-red">Bike rental {a.name}</Link>)}</div>
      <h2 className="mt-8 text-lg font-extrabold text-brand-charcoal">More guides</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{guides.filter((x) => x.slug !== g.slug).sort((x, y) => Number(g.related?.includes(y.slug) ?? 0) - Number(g.related?.includes(x.slug) ?? 0)).map((x) => <li key={x.slug}><Link href={`/guides/${x.slug}`} className="text-brand-red hover:underline">{x.title}</Link></li>)}</ul>
    </article>
  );
}
