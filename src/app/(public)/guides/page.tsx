import { getContent } from "@/lib/content";
import Link from "next/link";
import type { Metadata } from "next";
import { JsonLd, SITE_URL, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: "Sri Lanka Motorbike & Scooter Rental Guides | Sri Lanka Bike Rentals" },
  description: "Practical guides for renting and riding a scooter or motorbike in Sri Lanka: tourist requirements, driving licence rules for foreigners, scooter vs motorbike, and the Colombo to south coast route.",
  alternates: { canonical: "/guides" },
};
export const revalidate = 60;
export default async function GuidesHub() {
  const { guides: GUIDES } = await getContent();
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Sri Lanka bike rental guides", url: `${SITE_URL}/guides`, hasPart: GUIDES.map((g) => ({ "@type": "Article", headline: g.h1, url: `${SITE_URL}/guides/${g.slug}`, dateModified: g.updated })) };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <JsonLd data={ld} /><JsonLd data={breadcrumbJsonLd("Guides", "/guides")} />
      <h1 className="text-3xl font-extrabold text-brand-charcoal sm:text-4xl">Sri Lanka Bike Rental Guides</h1>
      <p className="mt-3 text-slate-600">Straight answers from our rental desk in Pannipitiya about renting and riding scooters and motorbikes in Sri Lanka.</p>
      <div className="mt-8 space-y-4">{GUIDES.map((g) => (
        <Link key={g.slug} href={`/guides/${g.slug}`} className="block rounded-2xl border bg-white p-5 shadow-sm transition hover:border-brand-red">
          <h2 className="text-xl font-extrabold text-brand-charcoal">{g.title}</h2><p className="mt-2 text-sm text-slate-600">{g.description}</p></Link>))}
      </div>
    </div>
  );
}
