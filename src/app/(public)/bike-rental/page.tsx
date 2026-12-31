import { getContent } from "@/lib/content";
import Link from "next/link";
import type { Metadata } from "next";
import { JsonLd, SITE_URL, breadcrumbJsonLd } from "@/lib/seo";
import { QuickAnswer, BookCta } from "@/components/public/SeoBlocks";

export const metadata: Metadata = {
  title: { absolute: "Bike Rental Areas in Sri Lanka — Colombo, Maharagama, Airport & Dikwella" },
  description: "Where to rent a scooter or motorbike with Sri Lanka Bike Rentals: Colombo, Maharagama, Pannipitiya, Nugegoda, Kottawa, Homagama, Battaramulla, Katunayake airport and Dikwella.",
  alternates: { canonical: "/bike-rental" },
};

export const revalidate = 60;
export default async function AreasHub() {
  const { areas: AREA_PAGES } = await getContent();
  const ld = { "@context": "https://schema.org", "@type": "ItemList", name: "Bike rental areas", itemListElement: AREA_PAGES.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/bike-rental/${a.slug}`, name: a.h1 })) };
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <JsonLd data={ld} /><JsonLd data={breadcrumbJsonLd("Bike rental areas", "/bike-rental")} />
      <h1 className="text-3xl font-extrabold text-brand-charcoal sm:text-4xl">Bike Rental Areas in Sri Lanka</h1>
      <QuickAnswer>Sri Lanka Bike Rentals is based in Arawwala, Pannipitiya, and serves Colombo and its southern suburbs. Pickup and drop-off are also available at Katunayake (airport area) and Dikwella on the south coast for LKR 5,000 each way.</QuickAnswer>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {AREA_PAGES.map((a) => (
          <Link key={a.slug} href={`/bike-rental/${a.slug}`} className="rounded-2xl border bg-white p-5 shadow-sm transition hover:border-brand-red hover:shadow-md">
            <h2 className="text-lg font-extrabold text-brand-charcoal">Bike rental {a.name}</h2>
            <p className="mt-2 line-clamp-3 text-sm text-slate-600">{a.description}</p>
          </Link>))}
      </div>
      <BookCta />
    </div>
  );
}
