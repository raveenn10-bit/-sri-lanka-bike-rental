"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Phone, MessageCircle, User } from "lucide-react";
import { useSite } from "@/components/public/SiteContext";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/bikes", label: "Available Motorcycles" },
  { href: "/how-to-rent", label: "How to Rent" },
  { href: "/booking", label: "Booking" },
  { href: "/payment-info", label: "Payment Info" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const BUSINESS_INFO = useSite();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md shadow-sm">
      {BUSINESS_INFO.promoText && <div className="bg-amber-400 px-4 py-1.5 text-center text-xs font-extrabold text-black">{BUSINESS_INFO.promoText}</div>}
      <div className="bg-brand-charcoal px-4 py-1.5 text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span className="truncate">
            {BUSINESS_INFO.locationShort} &bull; Open Daily {BUSINESS_INFO.openingHours} &bull; 1 Free Helmet Included
          </span>
          <div className="flex items-center gap-4">
            <a href={`tel:${BUSINESS_INFO.primaryPhoneIntl}`} className="inline-flex items-center gap-1 hover:text-white">
              <Phone className="h-3 w-3 text-brand-red" />
              {BUSINESS_INFO.primaryPhone} / {BUSINESS_INFO.secondaryPhone}
            </a>
          </div>
        </div>
      </div>

      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          {BUSINESS_INFO.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={BUSINESS_INFO.logoUrl} alt={BUSINESS_INFO.name} className="h-10 w-10 rounded-full object-cover" />
          ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-red font-extrabold tracking-tight text-white shadow-sm">
            SLBR
          </div>)}
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-brand-charcoal sm:text-lg">
              Sri Lanka <span className="text-brand-red">Bike Rentals</span>
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-500">
              {BUSINESS_INFO.tagline}
            </span>
          </div>
        </Link>

        <div className="hidden items-center gap-5 lg:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                pathname === item.href
                  ? "bg-red-50 text-brand-red"
                  : "text-slate-700 hover:text-brand-red"
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/customer/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3.5 py-2 text-xs font-bold text-brand-charcoal transition hover:border-brand-red hover:text-brand-red"
          >
            <User className="h-3.5 w-3.5" />
            Customer Login
          </Link>
          <a
            href={BUSINESS_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-red px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-deep"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp Inquiry
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-full p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>
      <div className="h-1 w-full bg-gradient-to-r from-brand-red via-amber-500 to-brand-deep" />

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-xl px-3 py-2 text-sm font-semibold",
                  pathname === item.href ? "bg-red-50 text-brand-red" : "text-slate-700"
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex gap-2">
              <Link
                href="/customer/login"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-full border border-slate-200 py-2.5 text-center text-xs font-bold text-brand-charcoal"
              >
                Customer Login
              </Link>
              <a
                href={BUSINESS_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 rounded-full bg-brand-red py-2.5 text-center text-xs font-bold text-white"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
