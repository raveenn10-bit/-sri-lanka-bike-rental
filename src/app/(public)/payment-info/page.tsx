import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Landmark, CreditCard, Banknote } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/constants/business";

export const metadata: Metadata = {
  alternates: { canonical: "/payment-info" },
  title: "Payment Information",
  description: `Accepted payment methods and Bank of Ceylon transfer details for ${BUSINESS_INFO.name} (${BUSINESS_INFO.registeredCompany}).`,
};

export default function PaymentInfoPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">
        Payment Methods &amp; Bank Details
      </span>
      <h1 className="mt-1 text-3xl font-extrabold text-brand-charcoal">Payment Information</h1>
      <p className="mt-2 text-sm text-slate-600">
        All rental payments and refundable security deposits are processed in Sri Lankan Rupees (LKR)
        under {BUSINESS_INFO.registeredCompany}.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Banknote className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 font-bold text-brand-charcoal">Cash</h2>
          <p className="mt-1 text-xs text-slate-500">Accepted at our Maharagama / Pannipitiya desk</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Landmark className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 font-bold text-brand-charcoal">Bank Transfer</h2>
          <p className="mt-1 text-xs text-slate-500">Reconciled with receipt reference</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <CreditCard className="h-6 w-6 text-brand-red" />
          <h2 className="mt-3 font-bold text-brand-charcoal">Card</h2>
          <p className="mt-1 text-xs text-slate-500">Debit &amp; Credit cards accepted</p>
        </div>
      </div>

      <div className="mt-8 rounded-3xl border border-slate-200 bg-brand-charcoal p-7 text-white shadow-lg">
        <div className="flex items-center gap-2.5 text-amber-400">
          <Building2 className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Official Bank Account</span>
        </div>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs text-slate-400">Bank</dt>
            <dd className="font-bold">{BUSINESS_INFO.bankDetails.bank}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Branch</dt>
            <dd className="font-bold">{BUSINESS_INFO.bankDetails.branch}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Account Name</dt>
            <dd className="font-bold">{BUSINESS_INFO.bankDetails.accountName}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Account Number</dt>
            <dd className="text-lg font-extrabold text-amber-400">{BUSINESS_INFO.bankDetails.accountNumber}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-8">
        <Link href="/booking" className="rounded-full bg-brand-red px-6 py-3 text-sm font-bold text-white hover:bg-brand-deep">
          Proceed to Booking
        </Link>
      </div>
    </div>
  );
}
