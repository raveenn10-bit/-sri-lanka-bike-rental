import { getDailyPlan } from "@/lib/dailyPlan";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd, bikeJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck, MessageCircle, CheckCircle2 } from "lucide-react";
import { getPublicBikeBySlug, getPublicCatalogue } from "@/lib/data/catalogue";
import { formatLKR } from "@/lib/utils";
import { Usd, FxNote } from "@/components/public/Usd";
import { RentalRequirements } from "@/components/public/RentalRequirements";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { FaqList } from "@/components/public/SeoBlocks";
import { AREA_PAGES, GUIDES } from "@/lib/seo-content";

export const revalidate = 30;

export async function generateStaticParams() {
  const bikes = await getPublicCatalogue();
  return bikes.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bike = await getPublicBikeBySlug(slug);
  if (!bike) return { title: "Bike Not Found" };
  return {
    title: `${bike.name} for Rent in Colombo & Maharagama — ${formatLKR(bike.daily_rate_lkr)}/day`,
    description: `Rent a ${bike.name} (${bike.engine_cc}cc, ${bike.transmission}) in Sri Lanka: ${formatLKR(bike.daily_rate_lkr)}/day, ${formatLKR(bike.weekly_rate_lkr)}/week, ${formatLKR(bike.monthly_rate_lkr)}/month. Free helmet, 100 km/day. Tourists: passport + licence, no guarantor. Airport pickup available.`,
    alternates: { canonical: `/bikes/${bike.slug}` },
    openGraph: { title: `${bike.name} Rental — Sri Lanka Bike Rentals`, images: [{ url: bike.image_url, alt: `${bike.name} for rent in Sri Lanka` }] },
  };
}

export default async function BikeDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bike = await getPublicBikeBySlug(slug);
  if (!bike) notFound();

  const isAvailable = bike.available_quantity > 0;
  const auto = /auto|cvt/i.test(String(bike.transmission));
  const bikeFaqs = [
    { q: `How much does it cost to rent a ${bike.name} in Sri Lanka?`, a: `${formatLKR(bike.daily_rate_lkr)} per day (100 km included), ${formatLKR(bike.weekly_rate_lkr)} per week (700 km) or ${formatLKR(bike.monthly_rate_lkr)} per month (3,000 km). A helmet is included free. Extra mileage is LKR 25 per km.` },
    { q: `Is the ${bike.name} good for beginners?`, a: auto ? `Yes. The ${bike.name} is an automatic (${bike.engine_cc}cc) with no gears, which makes it easy for beginners and city riding.` : `The ${bike.name} is a ${bike.engine_cc}cc geared motorcycle. It suits riders who are comfortable with gears and is better for longer rides than a scooter.` },
    { q: `Can tourists rent the ${bike.name}?`, a: `Yes. Foreign customers need a passport and a valid driving licence, no guarantor, and pay a LKR 30,000 or USD-equivalent deposit. Pickup at Katunayake airport or Dikwella is available for LKR 5,000.` },
  ];
  const whatsappText = encodeURIComponent(
    `Hello Sri Lanka Bike Rentals! I'd like to inquire about renting the ${bike.name} (Daily: ${formatLKR(bike.daily_rate_lkr)}).`
  );

  const dailyOff = (await getDailyPlan()).off;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <JsonLd data={bikeJsonLd(bike)} />
      <Link
        href="/bikes"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-red"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Bike Catalogue
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <Image
            src={bike.image_url}
            alt={`${bike.name} studio photo`}
            fill
            priority
            className="object-cover"
          />
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-charcoal px-3 py-1 text-xs font-bold uppercase text-white">
                {bike.category}
              </span>
              {isAvailable ? (
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  {bike.available_quantity} Currently Available
                </span>
              ) : (
                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700">
                  Currently Unavailable
                </span>
              )}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-brand-charcoal sm:text-4xl">
              {bike.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{bike.description}</p>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-brand-surface p-4 text-center">
              <span className="text-xs font-bold uppercase text-slate-500">Daily</span>
              <p className="mt-1 text-lg font-extrabold text-brand-red">
                {dailyOff ? "Paused" : <>{formatLKR(bike.daily_rate_lkr)} <Usd lkr={bike.daily_rate_lkr} /></>}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-brand-surface p-4 text-center">
              <span className="text-xs font-bold uppercase text-slate-500">Weekly</span>
              <p className="mt-1 text-lg font-extrabold text-brand-charcoal">
                {formatLKR(bike.weekly_rate_lkr)} <Usd lkr={bike.weekly_rate_lkr} />
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-brand-surface p-4 text-center">
              <span className="text-xs font-bold uppercase text-slate-500">Monthly</span>
              <p className="mt-1 text-lg font-extrabold text-brand-charcoal">
                {formatLKR(bike.monthly_rate_lkr)} <Usd lkr={bike.monthly_rate_lkr} />
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm">
            <div className="flex items-center gap-2.5 font-bold text-brand-deep">
              <ShieldCheck className="h-5 w-5 text-brand-red" />
              One Free Helmet Included
            </div>
            <span className="font-semibold text-slate-700">
              Deposit: LKR 10,000 (Sri Lankan) / LKR 30,000 (foreign)
            </span>
          </div>
          <FxNote />
          <RentalRequirements />

          {/* Specs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Specifications
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Transmission</dt>
                <dd className="font-bold text-brand-charcoal">{bike.transmission}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Fuel</dt>
                <dd className="font-bold text-brand-charcoal">{bike.fuel_type}</dd>
              </div>
              {Object.entries(bike.specs || {}).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-slate-500">{k}</dt>
                  <dd className="font-bold text-brand-charcoal">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-wrap gap-3">
            {isAvailable ? (
              <Link
                href={`/booking?model=${bike.slug}`}
                className="flex-1 rounded-xl bg-brand-red px-6 py-3.5 text-center text-sm font-bold text-white shadow-sm transition hover:bg-brand-deep"
              >
                Request Online Booking
              </Link>
            ) : (
              <span className="flex-1 cursor-not-allowed rounded-xl bg-slate-200 px-6 py-3.5 text-center text-sm font-bold text-slate-500">
                Currently Unavailable
              </span>
            )}
            <a
              href={`${BUSINESS_INFO.whatsappUrl}?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3.5 text-sm font-bold text-brand-charcoal transition hover:border-emerald-600 hover:text-emerald-700"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              WhatsApp Inquiry
            </a>
          </div>

          <p className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Pickup at {BUSINESS_INFO.address} ({BUSINESS_INFO.openingHours})
          </p>
        </div>
      </div>
      <section className="mt-12">
        <h2 className="text-2xl font-extrabold text-brand-charcoal">{bike.name} rental FAQ</h2>
        <FaqList faqs={bikeFaqs} />
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: bikeFaqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
        <h2 className="mt-8 text-lg font-extrabold text-brand-charcoal">Rent the {bike.name} in</h2>
        <div className="mt-3 flex flex-wrap gap-2">{AREA_PAGES.map((a) => <Link key={a.slug} href={`/bike-rental/${a.slug}`} className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:border-brand-red hover:text-brand-red">{a.name}</Link>)}</div>
        <p className="mt-6 text-sm text-slate-600">Planning a trip? Read <Link href={`/guides/${GUIDES[2].slug}`} className="font-semibold text-brand-red hover:underline">{GUIDES[2].title}</Link> and <Link href={`/guides/${GUIDES[0].slug}`} className="font-semibold text-brand-red hover:underline">{GUIDES[0].title}</Link>.</p>
      </section>
    </div>
  );
}
