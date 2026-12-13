import type { Metadata } from "next";
import { BUSINESS_INFO } from "@/lib/constants/business";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Privacy Policy",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
        Data Protection
      </span>
      <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal">Privacy Policy</h1>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
        <p>
          {BUSINESS_INFO.name} collects customer contact details, booking dates, and identity
          verification records solely to process motorcycle and scooter rentals, verify rider
          eligibility, and issue invoices and rental agreements.
        </p>
        <p>
          Uploaded identity documents (NIC, Passport, Driving Licence) are stored in private,
          access-controlled storage accessible only to authorized staff via signed URLs and are
          never displayed on public pages.
        </p>
        <p>
          For privacy inquiries or data requests, contact us at{" "}
          <a href={`mailto:${BUSINESS_INFO.email}`} className="font-semibold text-brand-red">
            {BUSINESS_INFO.email}
          </a>{" "}
          or {BUSINESS_INFO.primaryPhone}.
        </p>
      </div>
    </div>
  );
}
