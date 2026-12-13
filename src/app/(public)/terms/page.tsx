import type { Metadata } from "next";
import { BUSINESS_INFO } from "@/lib/constants/business";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: "Rental Terms & Conditions",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
        Rental Policy
      </span>
      <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal">
        Rental Terms &amp; Conditions
      </h1>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        Note: Final legal terms, late-return fee schedules, mileage limits, and cancellation rules are
        configurable by authorized administrators in the ERP Settings panel once confirmed.
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-700">
        <section>
          <h2 className="text-lg font-bold text-brand-charcoal">1. Rider Eligibility &amp; Documents</h2>
          <p className="mt-1">
            Renters must present a valid National Identity Card (NIC) or Passport along with a valid
            driving licence recognized in Sri Lanka for the selected vehicle class.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-brand-charcoal">2. Security Deposit</h2>
          <p className="mt-1">
            A refundable security deposit (LKR 10,000 or LKR 15,000 depending on the bike model) is
            collected at handover and refunded upon return inspection, subject to any approved
            deductions agreed with the renter.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-brand-charcoal">3. Safety &amp; Helmet</h2>
          <p className="mt-1">
            One safety-checked helmet is included free of charge with every rental. Riders must
            obey Sri Lankan traffic laws and wear a helmet at all times.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-brand-charcoal">4. Contact</h2>
          <p className="mt-1">
            For extensions or assistance, contact {BUSINESS_INFO.name} at {BUSINESS_INFO.primaryPhone}{" "}
            or {BUSINESS_INFO.email}.
          </p>
        </section>
      </div>
    </div>
  );
}
