import { DEFAULT_KMS, PLAN_INFO, kmLabel, rateOf, type PlanKms } from "@/lib/planInfo";
import type { RentalPlan } from "@/types/database";
import Link from "next/link";
import { AREA_PAGES } from "@/lib/seo-content";
import { MapPin, Phone, Mail, Clock, Facebook, Instagram, ArrowRight, ShieldCheck, HardHat, Gauge, BadgeCheck, Navigation } from "lucide-react";
import { BUSINESS_INFO as DEFAULT_INFO } from "@/lib/constants/business";
import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import type { SiteInfo } from "@/lib/site";
import { WhatsAppIcon } from "@/components/public/FloatingWhatsApp";

const EXPLORE = [["/bikes", "Our Bikes & Prices"], ["/booking", "Book a Bike"], ["/my-booking", "My Booking"], ["/how-to-rent", "How to Rent"], ["/payment-info", "Payment Info"], ["/faq", "FAQ"], ["/guides", "Rental Guides"], ["/bike-rental", "Rental Areas"]];
const COMPANY = [["/about", "About Us"], ["/contact", "Contact & Location"], ["/terms", "Rental Terms"], ["/privacy", "Privacy Policy"], ["/customer/login", "Customer Portal"]];
const PERKS = [[HardHat, "Free helmet"], [Gauge, "km"], [ShieldCheck, "Serviced bikes"], [BadgeCheck, "Registered company"]] as const;

export function Footer({ info, plan, plansText, kms = DEFAULT_KMS, guides }: { info?: SiteInfo; plan?: RentalPlan; plansText: string; kms?: PlanKms; guides: { slug: string; title: string }[] }) {
  const kmPerk = plan ? (kms[plan] ? `${kmLabel(kms[plan])} / ${PLAN_INFO[plan].per}` : "Unlimited km") : "Island-wide riding";
  const B = info ?? (DEFAULT_INFO as unknown as SiteInfo);
  const fromPrice = plan ? Math.min(...APPROVED_BIKE_CATALOGUE.map((b) => rateOf(b, plan))) : 0;
  return (
    <footer className="relative overflow-hidden bg-[#0b0b0f] text-slate-300">
      {/* CTA band */}
      <div className="relative bg-gradient-to-r from-brand-red via-red-700 to-brand-deep">
        <div className="absolute inset-0 opacity-15 [background-image:repeating-linear-gradient(135deg,#fff_0_2px,transparent_2px_14px)]" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-8 text-center sm:px-6 md:flex-row md:text-left">
          <div className="md:mr-auto">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-100">Ready to ride?</p>
            <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">Explore Sri Lanka on two wheels {plan && `— from Rs. ${fromPrice.toLocaleString("en-LK")}${PLAN_INFO[plan].suffix}`}</h2>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/booking" className="group inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-brand-red shadow-lg transition hover:-translate-y-0.5">
              Book Now <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>
            <a href={B.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border-2 border-white/70 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-white/10">
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp Us</a>
          </div>
        </div>
      </div>

      {/* road divider */}
      <div className="relative h-3 bg-[#1a1a20]">
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 [background-image:repeating-linear-gradient(90deg,#f59e0b_0_28px,transparent_28px_56px)] opacity-80" />
      </div>

      {/* perks strip */}
      <div className="border-b border-white/5 bg-[#111117]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-5 sm:px-6 md:grid-cols-4">
          {PERKS.map(([I, l]) => <div key={l} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-red/15 text-brand-red"><I className="h-5 w-5" /></span>
            <span className="text-sm font-bold text-white">{l === "km" ? kmPerk : l}</span></div>)}
        </div>
      </div>

      {/* main */}
      <div className="relative">
        <div className="pointer-events-none absolute -right-24 -top-10 h-80 w-80 rounded-full bg-brand-red/10 blur-3xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/bikes/yamaha-fz-v2-cutout.webp" alt="" aria-hidden className="pointer-events-none absolute -bottom-6 right-0 hidden w-[420px] opacity-[0.06] grayscale lg:block" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-16">
          <div className="col-span-2 space-y-4 lg:col-span-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={B.logoUrl || "/images/logo.webp"} alt={B.name} width={1400} height={834} className="h-24 w-auto" />
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">{B.tagline}</p>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">Scooter &amp; motorcycle rentals in Maharagama, Pannipitiya and Colombo — {plansText}. Operated by <b className="text-slate-200">{B.registeredCompany}</b>.</p>
            <div className="flex items-center gap-2.5">
              {[[B.facebookUrl, Facebook, "Facebook", "hover:bg-[#1877F2]"], [B.instagramUrl, Instagram, "Instagram", "hover:bg-gradient-to-tr hover:from-amber-500 hover:via-pink-600 hover:to-purple-600"]].map(([href, I, l, c]) => {
                const Icon = I as typeof Facebook;
                return <a key={l as string} href={href as string} target="_blank" rel="noopener noreferrer" aria-label={l as string} className={`flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-slate-200 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:text-white ${c}`}><Icon className="h-[18px] w-[18px]" /></a>;
              })}
              <a href={B.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-slate-200 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-[#25D366] hover:text-white"><WhatsAppIcon className="h-5 w-5" /></a>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-white">Explore</h3>
            <ul className="space-y-2.5 text-sm">{EXPLORE.map(([h, l]) => <li key={h}><Link href={h} className="group inline-flex items-center gap-1.5 transition hover:text-white"><span className="h-px w-0 bg-brand-red transition-all group-hover:w-3" />{l}</Link></li>)}</ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-white">Company</h3>
            <ul className="space-y-2.5 text-sm">{COMPANY.map(([h, l]) => <li key={h}><Link href={h} className="group inline-flex items-center gap-1.5 transition hover:text-white"><span className="h-px w-0 bg-brand-red transition-all group-hover:w-3" />{l}</Link></li>)}</ul>
          </div>

          <div className="col-span-2 lg:col-span-4">
            <h3 className="mb-4 text-xs font-extrabold uppercase tracking-[0.2em] text-white">Visit &amp; Contact</h3>
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm">
              <a href={B.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 hover:text-white"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" /><span>{B.address}</span></a>
              <p className="flex items-center gap-3"><Phone className="h-4 w-4 shrink-0 text-brand-red" />
                <span><a href="tel:+94774578474" className="font-semibold text-white hover:text-brand-red">{B.primaryPhone}</a><span className="text-slate-500"> / </span><a href="tel:+94774578474" className="font-semibold text-white hover:text-brand-red">{B.secondaryPhone}</a></span></p>
              <a href={`mailto:${B.email}`} className="flex items-center gap-3 break-all hover:text-white"><Mail className="h-4 w-4 shrink-0 text-brand-red" />{B.email}</a>
              <p className="flex items-center gap-3"><Clock className="h-4 w-4 shrink-0 text-brand-red" />Open daily · {B.openingHours}</p>
              <a href={B.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-brand-red"><Navigation className="h-4 w-4" />Get directions</a>
            </div>
          </div>
        </div>

        {/* popular bikes */}
        <div className="relative mx-auto max-w-7xl px-4 pb-10 sm:px-6">
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-slate-500">Bike rental areas</p>
          <div className="mb-6 flex flex-wrap gap-2">{AREA_PAGES.map((a) => <Link key={a.slug} href={`/bike-rental/${a.slug}`} className="rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-brand-red hover:text-white">Bike rental {a.name}</Link>)}</div>
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-slate-500">Guides</p>
          <div className="mb-6 flex flex-wrap gap-2">{guides.map((g) => <Link key={g.slug} href={`/guides/${g.slug}`} className="rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-brand-red hover:text-white">{g.title}</Link>)}</div>
          <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-slate-500">Popular rentals</p>
          <div className="flex flex-wrap gap-2">{APPROVED_BIKE_CATALOGUE.map((b) =>
            <Link key={b.slug} href={`/bikes/${b.slug}`} className="rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-brand-red hover:bg-brand-red/10 hover:text-white">{b.name} rental</Link>)}</div>
        </div>
      </div>

      {/* bottom bar */}
      <div className="border-t border-white/5 bg-black/40 px-4 py-5 text-xs text-slate-500 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <p>&copy; {new Date().getFullYear()} {B.name} — {B.registeredCompany}. All rights reserved.</p>
          <p>Cash · Bank transfer · Card &nbsp;|&nbsp; Engineered by{" "}
            <a href={B.developer.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-slate-300 hover:text-brand-red">{B.developer.name}</a></p>
        </div>
      </div>
    </footer>
  );
}
