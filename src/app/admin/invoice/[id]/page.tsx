import { notFound } from "next/navigation";
import { cfEnv } from "@/lib/cf";
import { computeInvoice, whatsappSummary, type BookingRow } from "@/lib/billing/invoice";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";
import { PrintButton, BackButton } from "@/components/admin/PrintButton";
import { AutoPrint } from "@/components/admin/AutoPrint";

export const dynamic = "force-dynamic";
export default async function InvoicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams?: Promise<{ print?: string }> }) {
  const autoPrint = !!(await searchParams)?.print;
  const { id } = await params;
  const { DB } = await cfEnv(); if (!DB) notFound();
  const { results } = await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr, COALESCE(b.deposit_lkr,m.deposit_lkr) AS deposit_lkr
    FROM bookings b JOIN bike_models m ON m.id=b.model_id WHERE b.id=?`).bind(id).all<BookingRow>();
  const b = results[0]; if (!b) notFound();
  const i = computeInvoice(b);
  const pays = (await DB.prepare("SELECT amount_lkr, method, kind, created_at FROM payments WHERE booking_id=? AND status='confirmed' ORDER BY created_at").bind(id).all<{ amount_lkr: number; method: string; kind: string; created_at: string }>()).results;
  const dt = (s: string) => new Date(s).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });
  const wa = `https://wa.me/${(b.customer_phone || "").replace(/\D/g, "").replace(/^0/, "94")}?text=${encodeURIComponent(whatsappSummary(b))}`;
  return (
    <div className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0">
      <style>{`@page{size:A4;margin:0}@media print{html,body{width:210mm}}`}</style>
      {autoPrint && <AutoPrint />}
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap gap-2 px-2 print:hidden">
        <BackButton />
        <PrintButton />
        <a href={wa} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white">Share summary on WhatsApp</a>
      </div>
      <article className="mx-auto flex min-h-[297mm] w-[210mm] max-w-full flex-col bg-white p-[14mm] text-[11pt] text-slate-800 shadow-xl print:shadow-none">
        <header className="flex items-start justify-between border-b-4 border-brand-red pb-5">
          <div>
            <div className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/logo-dark.webp" alt="Sri Lanka Bike Rentals" className="h-16 w-auto [print-color-adjust:exact] [-webkit-print-color-adjust:exact]" />
              <div><p className="text-xl font-extrabold text-brand-charcoal">Sri Lanka <span className="text-brand-red">Bike Rentals</span></p>
                <p className="text-[9pt] font-semibold uppercase tracking-wider text-slate-500">EVOLUTION HOLDINGS (PRIVATE) LIMITED</p></div></div>
            <p className="mt-3 text-[9pt] leading-relaxed text-slate-500">{BUSINESS_INFO.address}<br />{BUSINESS_INFO.primaryPhone} / {BUSINESS_INFO.secondaryPhone} • {BUSINESS_INFO.email}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black tracking-tight text-brand-charcoal">INVOICE</p>
            <p className="mt-1 text-[10pt] font-bold">{b.booking_number}</p>
            <p className="text-[9pt] text-slate-500">Date: {dt(new Date().toISOString())}</p>
            <span className={`mt-2 inline-block rounded-full px-3 py-1 text-[9pt] font-bold ${i.balance <= 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-brand-deep"}`}>{i.balance <= 0 ? "PAID" : "BALANCE DUE"}</span>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-2 gap-6 text-[10pt]">
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-[8pt] font-bold uppercase text-slate-500">Billed to</p>
            <p className="mt-1 font-bold">{b.customer_name}</p><p>{b.customer_phone}</p>{b.customer_nic && <p>NIC: {b.customer_nic}</p>}{b.customer_email && <p>{b.customer_email}</p>}</div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-[8pt] font-bold uppercase text-slate-500">Rental details</p>
            <p className="mt-1 font-bold">{b.model_name} — {b.rental_plan}</p><p>Plate: <b>{b.unit_plate || "—"}</b></p><p>Pickup: {dt(b.pickup_at)}</p><p>Expected return: {dt(b.return_at)}</p>{b.actual_return_at && <p>Actual return: {dt(b.actual_return_at)}</p>}
            <p className="text-[9pt] text-slate-500">Helmets out {b.helmets_out ?? 1}{b.helmets_in != null ? ` / in ${b.helmets_in}` : ""} • Late fee Rs. {(b.late_rate_lkr ?? 3000).toLocaleString("en-LK")} per 24h</p>
            <p>Mileage: {i.usedKm ?? "—"} km used / {i.allowanceKm} km allowed</p>
            {b.odometer_out != null && <p className="text-[9pt] text-slate-500">Odometer {b.odometer_out} → {b.odometer_in ?? "—"}</p>}</div>
        </section>

        <table className="mt-6 w-full text-[10pt]">
          <thead><tr className="bg-brand-charcoal text-left text-[9pt] uppercase text-white"><th className="rounded-l-lg px-3 py-2">Description</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right">Rate</th><th className="rounded-r-lg px-3 py-2 text-right">Amount</th></tr></thead>
          <tbody>{i.lines.map((l) => <tr key={l.label} className="border-b border-slate-100"><td className="px-3 py-2.5">{l.label}</td><td className="px-3 py-2.5 text-right">{l.qty}</td><td className="px-3 py-2.5 text-right">{formatLKR(l.rate)}</td><td className="px-3 py-2.5 text-right font-semibold">{formatLKR(l.amount)}</td></tr>)}</tbody>
        </table>

        <section className="mt-5 flex justify-between gap-6">
          <div className="max-w-[45%] rounded-xl border border-dashed border-slate-300 p-4 text-[9pt]">
            <p className="font-bold text-brand-charcoal">Bank transfer</p><p>Bank of Ceylon — Maharagama</p><p>EVOLUTION HOLDINGS PVT LTD</p><p className="font-bold">A/C 89443722</p>
            {b.payment_method && <p className="mt-2 text-slate-500">Paid via: {b.payment_method}</p>}
          </div>
          <div className="w-[48%] space-y-1.5 text-[10pt]">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatLKR(i.subtotal)}</span></div>
            {i.discount > 0 && <div className="flex justify-between text-emerald-700"><span>Discount{i.discountPct ? ` (${i.discountPct}%)` : ""}</span><span>-{formatLKR(i.discount)}</span></div>}
            <div className="flex justify-between border-t pt-1.5 text-[12pt] font-extrabold"><span>Total</span><span>{formatLKR(i.total)}</span></div>
            <div className="flex justify-between"><span>Paid</span><span>{formatLKR(b.paid_lkr)}</span></div>
            <div className="flex justify-between rounded-lg bg-brand-red px-3 py-2 text-[12pt] font-extrabold text-white"><span>Balance</span><span>{formatLKR(i.balance)}</span></div>
            <div className="flex justify-between text-[9pt] text-slate-500"><span>Refundable security deposit (held)</span><span>{formatLKR(i.deposit)}</span></div>
          </div>
        </section>

        {pays.length > 0 && <section className="mt-5 text-[9pt]"><p className="mb-1 font-bold uppercase text-slate-500">Payments received</p>
          <table className="w-full"><tbody>{pays.map((p, k) => <tr key={k} className="border-b border-slate-100"><td className="py-1">{dt(p.created_at.replace(" ", "T") + (p.created_at.includes("Z") ? "" : "Z"))}</td><td className="py-1 capitalize">{p.kind}</td><td className="py-1 capitalize">{p.method}</td><td className="py-1 text-right font-semibold">{formatLKR(p.amount_lkr)}</td></tr>)}</tbody></table></section>}
        {b.notes && <p className="mt-5 text-[9pt] text-slate-600"><b>Notes:</b> {b.notes}</p>}
        <footer className="mt-auto border-t pt-4 text-center text-[8pt] text-slate-500">
          Excess mileage Rs. {25}/km • Late return as agreed per 24h after 1-hour grace • One free helmet included<br />
          Thank you for riding with Sri Lanka Bike Rentals — Building Trust. Creating Opportunities.
        </footer>
      </article>
    </div>
  );
}
