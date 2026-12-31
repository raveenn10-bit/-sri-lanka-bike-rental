import { getContent } from "@/lib/content";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  CheckCircle2,
  Globe,
  UserCheck,
  Wrench,
} from "lucide-react";
import { CustomerStories, type Review } from "@/components/public/CustomerStories";
import { cfEnv } from "@/lib/cf";
import { getSite } from "@/lib/site";
import { JsonLd, faqJsonLd, offerCatalogJsonLd } from "@/lib/seo";
import { AREA_PAGES } from "@/lib/seo-content";
import { SinhalaInfo } from "@/components/public/SinhalaInfo";
import { HeroShowcase } from "@/components/public/HeroShowcase";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { BUSINESS_INFO } from "@/lib/constants/business";
import {
  AvailabilitySearchBar,
  FeaturedFleetSection,
  PricingComparisonTable,
  FaqAccordion,
} from "@/components/public/HomeInteractive";

export const revalidate = 60;

import type { Metadata } from "next";
export async function generateMetadata(): Promise<Metadata> { const { text } = await getContent(); return {
  title: { absolute: "Sri Lanka Bike Rentals | Scooter & Motorbike Hire in Colombo" },
  description: text("Scooter and motorbike hire from our Pannipitiya office near Colombo, Sri Lanka. {Plans} plans for locals and tourists, free helmet, pickup at Katunayake airport or Dikwella. Call 077 457 8474."),
  alternates: { canonical: "/" },
}; }

export default async function HomePage() {
  const bikes = await getPublicCatalogue();
  const { DB } = await cfEnv();
  const site = await getSite();
  const { plans, helmetRate, kms, faqs, text } = await getContent();
  const reviews: Review[] = DB ? await DB.prepare("SELECT id,name,country,rating,text,photo,source FROM reviews WHERE is_published=1 ORDER BY created_at DESC LIMIT 9").all<Review>().then((r) => r.results).catch(() => []) : [];

  return (
    <div className="bg-white">
      <HeroShowcase bikes={bikes} plans={plans} />

      {/* 2. Bike Availability Search */}
      <div className="px-4 sm:px-6">
        <AvailabilitySearchBar plans={plans} />
      </div>

      {/* 3. Featured Rental Bikes + Daily/Weekly/Monthly Selector */}
      <FeaturedFleetSection bikes={bikes} plans={plans} helmetRate={helmetRate} kms={kms} />

      {/* 4. One Free Helmet Included Promotion */}
      <section className="bg-brand-surface py-14">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <Image
              src="/images/hero/promo-rental-plans.webp"
              alt="Scooter rental with one free helmet"
              fill
              className="object-cover"
            />
          </div>
          <div className="space-y-5">
            <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-deep">
              Included With Every Rental
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-brand-charcoal">
              One Free Helmet Included &amp; Flexible Rental Plans
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Every scooter and motorcycle rental includes one clean, safety-checked helmet at zero
              extra charge. {text("{Plans} plans")} in LKR with clear refundable
              security deposits.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                <div>
                  <h3 className="text-sm font-bold text-brand-charcoal">1 Free Helmet</h3>
                  <p className="text-xs text-slate-500">Included with every bike. Extra helmet Rs. {helmetRate.toLocaleString("en-LK")}/day</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                <Wrench className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
                <div>
                  <h3 className="text-sm font-bold text-brand-charcoal">Workshop Inspected</h3>
                  <p className="text-xs text-slate-500">Brakes, tires, and lights checked pre-handover</p>
                </div>
              </div>
            </div>
            <Link
              href="/booking"
              className="inline-flex rounded-xl bg-brand-red px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-deep"
            >
              Calculate Your Rental &amp; Book
            </Link>
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Simple Process</span>
          <h2 className="mt-1 text-3xl font-extrabold text-brand-charcoal">How It Works</h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Choose Your Bike & Plan",
              desc: text("Select from our scooters or 150cc motorcycles on {plans} rates and submit a booking request or message us on WhatsApp."),
            },
            {
              step: "02",
              title: "Verify & Collect in Pannipitiya",
              desc: "Bring your NIC or Passport + Driving Licence, complete the rental agreement & refundable deposit, and receive your free helmet.",
            },
            {
              step: "03",
              title: "Ride & Return Smoothly",
              desc: "Explore Colombo, the southern coast, or the hill country. Return the bike for inspection and collect your refundable deposit.",
            },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-sm font-extrabold text-brand-red">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-extrabold text-brand-charcoal">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Company Introduction & Photography Gallery */}
      <section className="bg-brand-charcoal py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
                Our Fleet &amp; Service Experience
              </span>
              <h2 className="mt-1 text-3xl font-extrabold">Built for Reliable Sri Lankan Travel</h2>
            </div>
            <p className="max-w-md text-xs text-slate-400">
              Note: Visuals below are illustrative lifestyle &amp; showroom placeholders until official
              on-site company photography is uploaded.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { src: "/images/company/showroom-fleet-showcase.webp", label: "Clean Fleet Preparation" },
              { src: "/images/company/professional-handover.webp", label: "Friendly Handover & Helmet" },
              { src: "/images/company/workshop-inspection.webp", label: "Safety & Brake Inspection" },
              { src: "/images/lifestyle/colombo-urban-ride.webp", label: "Colombo City Commuting" },
              { src: "/images/lifestyle/coastal-tourists-scooters.webp", label: "Southern Coast Touring" },
              { src: "/images/lifestyle/mountain-tea-estate-ride.webp", label: "Hill Country Adventures" },
            ].map((img) => (
              <div key={img.src} className="group relative aspect-[16/10] overflow-hidden rounded-2xl bg-slate-800">
                <Image
                  src={img.src}
                  alt={img.label}
                  fill
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-4 text-sm font-bold text-white">{img.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Rental Pricing Comparison */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
            Transparent Rates
          </span>
          <h2 className="mt-1 text-3xl font-extrabold text-brand-charcoal">
            Rental Pricing Comparison (LKR)
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            All rates are in Sri Lankan Rupees (LKR). Security deposits are refundable upon return inspection.
          </p>
        </div>
        <PricingComparisonTable bikes={bikes} plans={plans} kms={kms} />
      </section>

      {/* 8 & 9. Why Choose Us + Local & International Customer Sections */}
      <section className="bg-brand-surface py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-red-50 p-2.5 text-brand-red">
                  <UserCheck className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-extrabold text-brand-charcoal">
                  For Local Sri Lankan Riders
                </h3>
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                  {text("Affordable {plans} commuter packages")} starting from LKR 2,500/day.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                  Quick verification with your Sri Lankan NIC and valid Driving Licence.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                  Convenient Pannipitiya pickup location with direct WhatsApp support.
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-red-50 p-2.5 text-brand-red">
                  <Globe className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-extrabold text-brand-charcoal">
                  For International Tourists
                </h3>
              </div>
              <ul className="mt-5 space-y-3 text-sm text-slate-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                  Transparent LKR pricing with zero hidden tourist markups and 1 free helmet included.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                  Passport and a driving licence valid in Sri Lanka (IDP with local endorsement, or a DMT temporary licence). No guarantor needed; deposit LKR 30,000 or USD equivalent.
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                  Reliable scooters for coastal roads and 150cc motorcycles for hill-country routes.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Customer gallery + genuine reviews (admin-managed) */}
      <CustomerStories reviews={reviews} googleUrl={site.googleMapsUrl} whatsappUrl={site.whatsappUrl} />

      <SinhalaInfo plans={plans} kms={kms} />
      {/* SEO / GEO: local intent content */}
      <section className="bg-white py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="text-2xl font-extrabold text-brand-charcoal sm:text-3xl">Bike &amp; Scooter Rental in Colombo, Maharagama and Pannipitiya</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">Sri Lanka Bike Rentals offers <b>{text("{plans}")} scooter and motorcycle rentals</b> from our office in Arawwala, Pannipitiya — minutes from Maharagama, Kottawa and Nugegoda, and easy to reach from Colombo city. Choose a fuel-efficient <b>Honda Dio, TVS Wego or TVS Ntorq scooter</b> for city rides, or a <b>Bajaj Pulsar 150 or Yamaha FZ</b> for long trips to Kandy, Ella, Galle and the hill country. Prices start from <b>Rs. 2,500 per day</b>, every rental includes a <b>free helmet</b>. {text("[daily|Daily rentals include {km:daily}.] [weekly|Weekly rentals include {km:weekly}.] [monthly|Monthly rentals include {km:monthly} and are popular with students and working professionals.]")}</p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">To rent, Sri Lankan customers bring their NIC, driving licence, a guarantor&apos;s NIC and a utility bill or paysheet (deposit LKR 10,000). Foreign tourists need only a passport and a valid driving licence (deposit LKR 30,000 or USD equivalent). Pickup and drop-off are also available at Katunayake airport and Dikwella. See <Link href="/how-to-rent" className="font-semibold text-brand-red">how to rent</Link> or <Link href="/booking" className="font-semibold text-brand-red">book online</Link>.</p>
          <div className="mt-4 flex flex-wrap gap-2">{AREA_PAGES.map((a) => <Link key={a.slug} href={`/bike-rental/${a.slug}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-brand-red hover:text-white">Bike rental {a.name}</Link>)}</div>
        </div>
      </section>
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={offerCatalogJsonLd(bikes, plans)} />

      {/* 11. Frequently Asked Questions */}
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="mb-8 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-red">FAQ</span>
          <h2 className="mt-1 text-3xl font-extrabold text-brand-charcoal">
            Frequently Asked Questions
          </h2>
        </div>
        <FaqAccordion faqs={faqs} />
      </section>

      {/* 12. Contact & Google Maps */}
      <section className="relative overflow-hidden bg-brand-charcoal py-16 text-white">
        <Image
          src="/images/hero/contact-dusk-bg.webp"
          alt="Pannipitiya street at dusk"
          fill
          className="object-cover opacity-25"
        />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
              Visit Us in Pannipitiya
            </span>
            <h2 className="text-3xl font-extrabold">Ready to Hit the Road?</h2>
            <p className="text-sm text-slate-300">
              Reach us by phone, WhatsApp, or visit our Pannipitiya location between 8:00 AM and 6:00 PM.
            </p>
            <div className="space-y-2.5 pt-2 text-sm">
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-brand-red" />
                {BUSINESS_INFO.address}
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-brand-red" />
                {BUSINESS_INFO.primaryPhone} / {BUSINESS_INFO.secondaryPhone}
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-brand-red" />
                {BUSINESS_INFO.openingHours}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-3">
              <a
                href={BUSINESS_INFO.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-charcoal transition hover:bg-slate-100"
              >
                Open in Google Maps
              </a>
              <a
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl bg-brand-red px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-deep"
              >
                Chat on WhatsApp
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur">
            <h3 className="text-lg font-bold text-white">Quick Location Overview</h3>
            <p className="mt-2 text-sm text-slate-300">
              572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya — easily accessible from Maharagama,
              Kottawa, Nugegoda, and Colombo southern routes.
            </p>
            <div className="mt-5 flex flex-col gap-2 text-xs text-slate-300">
              <span>Email: {BUSINESS_INFO.email}</span>
              <span>Currency: {BUSINESS_INFO.currency}</span>
              <span>Timezone: {BUSINESS_INFO.timezone}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
