import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock, MessageCircle, ExternalLink } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/constants/business";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact & Location",
  description: `Contact ${BUSINESS_INFO.name} at ${BUSINESS_INFO.address} or call ${BUSINESS_INFO.primaryPhone}.`,
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Get in Touch</span>
        <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal sm:text-4xl">
          Contact &amp; Pickup Location
        </h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-brand-charcoal">{BUSINESS_INFO.name}</h2>
          <div className="space-y-4 text-sm text-slate-700">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
              <div>
                <span className="block font-bold">Address</span>
                <span>{BUSINESS_INFO.address}</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
              <div>
                <span className="block font-bold">Phone Numbers</span>
                <a href={`tel:${BUSINESS_INFO.primaryPhone}`} className="block hover:text-brand-red">
                  {BUSINESS_INFO.primaryPhone} (Primary)
                </a>
                <a href={`tel:${BUSINESS_INFO.secondaryPhone}`} className="block hover:text-brand-red">
                  {BUSINESS_INFO.secondaryPhone} (Secondary)
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
              <div>
                <span className="block font-bold">Email</span>
                <a href={`mailto:${BUSINESS_INFO.email}`} className="hover:text-brand-red">
                  {BUSINESS_INFO.email}
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
              <div>
                <span className="block font-bold">Opening Hours</span>
                <span>{BUSINESS_INFO.openingHours}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={BUSINESS_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              Chat on WhatsApp
            </a>
            <a
              href={BUSINESS_INFO.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-brand-charcoal hover:border-brand-red"
            >
              Google Maps
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-brand-surface p-6">
          <div>
            <h2 className="text-lg font-extrabold text-brand-charcoal">Directions &amp; Socials</h2>
            <p className="mt-2 text-sm text-slate-600">
              Located in Arawwala, Pannipitiya — convenient access from Colombo, Maharagama, and
              Kottawa. Use our verified Google Maps link for turn-by-turn navigation.
            </p>
          </div>
          <div className="mt-6 space-y-2.5 text-sm font-semibold">
            <a
              href={BUSINESS_INFO.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-brand-red"
            >
              <span>Facebook Page</span>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </a>
            <a
              href={BUSINESS_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-brand-red"
            >
              <span>Instagram (@sri_lanka_bike_rentals)</span>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
