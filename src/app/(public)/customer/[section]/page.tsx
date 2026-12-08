import Link from "next/link";
import { notFound } from "next/navigation";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";

const TABS = ["dashboard", "bookings", "rentals", "invoices", "payments", "agreements", "profile"] as const;
// Fictional demo record — replaced by RLS-protected Supabase queries in production.
const DEMO = { name: "Demo Customer", model: "Honda Dio BS4", start: "2026-12-06 09:00", due: "2026-12-13 09:00", total: 12000, advance: 5000, deposit: 10000, extra: 0, km: 700 };

export function generateStaticParams() { return TABS.map((section) => ({ section })); }

export default async function CustomerSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!TABS.includes(section as (typeof TABS)[number])) notFound();
  const bal = DEMO.total + DEMO.extra - DEMO.advance;
  const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="mb-4 rounded-lg bg-amber-50 p-2.5 text-xs font-semibold text-amber-800">Demo Mode — sample data. Live data appears after Supabase is connected.</p>
      <h1 className="text-2xl font-extrabold text-brand-charcoal">Welcome, {DEMO.name}</h1>
      <nav className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {TABS.map((t) => <Link key={t} href={`/customer/${t}`} className={`rounded-full px-4 py-2 text-xs font-bold capitalize ${t === section ? "bg-brand-red text-white" : "bg-slate-100 text-slate-700"}`}>{t}</Link>)}
      </nav>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Total rental", DEMO.total], ["Advance paid", DEMO.advance], ["Outstanding", bal], ["Security deposit", DEMO.deposit]].map(([l, v]) =>
          <div key={l} className={card}><p className="text-xs font-bold uppercase text-slate-500">{l}</p><p className="mt-1 text-xl font-extrabold text-brand-charcoal">{formatLKR(v as number)}</p></div>)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className={card}><h2 className="font-extrabold text-brand-charcoal">Active booking</h2>
          <dl className="mt-3 space-y-1.5 text-sm text-slate-600"><div>Model: <b>{DEMO.model}</b></div><div>Start: {DEMO.start}</div><div>Return by: {DEMO.due}</div><div>Mileage allowance: {DEMO.km} km</div><div>Status: <span className="font-bold text-emerald-600">Active</span></div></dl></div>
        <div className={card}><h2 className="font-extrabold text-brand-charcoal">Pay the balance by bank transfer</h2>
          <p className="mt-3 text-sm text-slate-600">Bank of Ceylon — Maharagama<br />EVOLUTION HOLDINGS PVT LTD<br /><b>89443722</b></p>
          <p className="mt-2 text-xs text-slate-500">Uploaded receipts stay “Pending Verification” until staff confirm the payment.</p>
          <a href={BUSINESS_INFO.whatsappUrl} className="mt-3 inline-block rounded-xl bg-brand-red px-4 py-2 text-xs font-bold text-white">Send receipt via WhatsApp</a></div>
      </div>
    </div>
  );
}
