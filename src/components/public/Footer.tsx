import Link from "next/link";
import { MapPin, Phone, Mail, Clock, Facebook, Instagram } from "lucide-react";
import { BUSINESS_INFO as DEFAULT_INFO } from "@/lib/constants/business";
import type { SiteInfo } from "@/lib/site";

export function Footer({ info }: { info?: SiteInfo }) {
  const BUSINESS_INFO = info ?? (DEFAULT_INFO as unknown as SiteInfo);
  return (
    <footer className="bg-brand-charcoal text-slate-300">
      <div className="h-1 w-full bg-gradient-to-r from-brand-red via-amber-500 to-brand-deep" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4 md:gap-10 md:py-14">
        <div className="col-span-2 space-y-3 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-red font-extrabold text-white">
              SLBR
            </div>
            <span className="text-lg font-extrabold text-white">{BUSINESS_INFO.name}</span>
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
            {BUSINESS_INFO.tagline}
          </p>
          <p className="text-sm leading-relaxed text-slate-400">
            Operated by <strong className="text-white">{BUSINESS_INFO.registeredCompany}</strong>.
            Flexible daily, weekly, and monthly motorcycle rentals in {BUSINESS_INFO.locationShort}.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <a
              href={BUSINESS_INFO.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="rounded-full bg-slate-800 p-2 text-slate-300 transition hover:bg-brand-red hover:text-white"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="rounded-full bg-slate-800 p-2 text-slate-300 transition hover:bg-brand-red hover:text-white"
            >
              <Instagram className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Explore</h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/bikes" className="hover:text-white">Available Motorcycles</Link></li>
            <li><Link href="/how-to-rent" className="hover:text-white">How to Rent</Link></li>
            <li><Link href="/booking" className="hover:text-white">Booking / Inquiry</Link></li>
            <li><Link href="/payment-info" className="hover:text-white">Payment Information</Link></li>
            <li><Link href="/faq" className="hover:text-white">Frequently Asked Questions</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Company &amp; Legal</h3>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            <li><Link href="/terms" className="hover:text-white">Rental Terms &amp; Conditions</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/customer-login" className="hover:text-white">Customer Portal</Link></li>
          </ul>
        </div>

        <div className="space-y-3 text-sm">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">Contact</h3>
          <p className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
            <span>{BUSINESS_INFO.address}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <Phone className="h-4 w-4 shrink-0 text-brand-red" />
            <span>
              <a href={`tel:${BUSINESS_INFO.primaryPhoneIntl}`} className="hover:text-white">{BUSINESS_INFO.primaryPhone}</a>
              {" / "}
              <a href={`tel:${BUSINESS_INFO.secondaryPhoneIntl}`} className="hover:text-white">{BUSINESS_INFO.secondaryPhone}</a>
            </span>
          </p>
          <p className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 shrink-0 text-brand-red" />
            <a href={`mailto:${BUSINESS_INFO.email}`} className="hover:text-white">{BUSINESS_INFO.email}</a>
          </p>
          <p className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-brand-red" />
            <span>Daily: {BUSINESS_INFO.openingHours}</span>
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-5 text-xs text-slate-400 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {BUSINESS_INFO.name} — {BUSINESS_INFO.registeredCompany}. All rights reserved.
          </p>
          <p>
            Engineered by{" "}
            <a
              href={BUSINESS_INFO.developer.website}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-200 hover:text-brand-red"
            >
              {BUSINESS_INFO.developer.name}
            </a>{" "}
            ({BUSINESS_INFO.developer.phone})
          </p>
        </div>
      </div>
    </footer>
  );
}
