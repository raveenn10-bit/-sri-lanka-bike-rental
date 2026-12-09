import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/customer";
import { cfEnv } from "@/lib/cf";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";
import { CustomerLogout } from "@/components/public/CustomerLogout";

export const dynamic = "force-dynamic";
const TABS = ["dashboard", "bookings", "invoices", "payments", "profile"] as const;
const dt = (s: string) => new Date(s).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });

export default async function CustomerSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!TABS.includes(section as (typeof TABS)[number])) notFound();
  const me = await getCustomer(); if (!me) redirect("/customer/login");
  const { DB } = await cfEnv();
  const bookings = DB ? (await DB.prepare(`SELECT b.*, m.name AS model_name, m.daily_rate_lkr, m.weekly_rate_lkr, m.monthly_rate_lkr FROM bookings b JOIN bike_models m ON m.id=b.model_id
    WHERE (b.customer_nic=? AND b.customer_nic IS NOT NULL) OR b.customer_phone=? ORDER BY b.pickup_at DESC`).bind(me.nic, me.phone).all<BookingRow>()).results : [];
  const payments = DB && bookings.length ? (await DB.prepare(`SELECT p.*, b.booking_number FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE p.booking_id IN (${bookings.map(() => "?").join(",")}) ORDER BY p.created_at DESC`).bind(...bookings.map((b) => b.id)).all<{ id: string; amount_lkr: number; method: string; kind: string; status: string; created_at: string; booking_number: string }>()).results : [];
  const active = bookings.find((b) => b.status === "active");
  const outstanding = bookings.filter((b) => b.status !== "cancelled").reduce((s, b) => s + Math.max(0, computeInvoice(b).balance), 0);
  const card = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm";
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase text-slate-500">Customer portal</p><h1 className="text-2xl font-extrabold text-brand-charcoal">Hi, {me.full_name.split(" ")[0]}</h1></div><CustomerLogout /></div>
      <nav className="mt-4 flex gap-2 overflow-x-auto pb-2">{TABS.map((t) => <Link key={t} href={`/customer/${t}`} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold capitalize ${t === section ? "bg-brand-red text-white" : "bg-slate-100 text-slate-700"}`}>{t}</Link>)}</nav>

      {section === "dashboard" && <div className="mt-4 space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["Bookings", String(bookings.length)], ["Active rental", active ? active.model_name ?? "Yes" : "None"], ["Paid to date", formatLKR(bookings.reduce((s, b) => s + (b.paid_lkr || 0), 0))], ["Outstanding", formatLKR(outstanding)]].map(([l, v]) =>
            <div key={l} className={card}><p className="text-[11px] font-bold uppercase text-slate-500">{l}</p><p className="mt-1 truncate text-lg font-extrabold text-brand-charcoal">{v}</p></div>)}</div>
        {active && <div className={card}><h2 className="font-extrabold">Current rental</h2><div className="mt-2 grid gap-1 text-sm text-slate-600 sm:grid-cols-2">
          <p>Bike: <b>{active.model_name}</b> {active.unit_plate && <span className="rounded bg-yellow-300 px-1 text-xs font-extrabold text-black">{active.unit_plate}</span>}</p><p>Return by: <b>{dt(active.return_at)}</b></p>
          <p>Mileage allowance: {computeInvoice(active).allowanceKm} km</p><p>Balance: <b className="text-brand-red">{formatLKR(computeInvoice(active).balance)}</b></p></div>
          <Link href={`/customer/invoice/${active.id}`} className="mt-3 inline-block rounded-xl bg-brand-red px-4 py-2 text-xs font-bold text-white">View invoice</Link></div>}
        <div className={card}><h2 className="font-extrabold">Pay by bank transfer</h2><p className="mt-1 text-sm text-slate-600">{BUSINESS_INFO.bankDetails.bank} — {BUSINESS_INFO.bankDetails.branch} · {BUSINESS_INFO.bankDetails.accountName} · <b>{BUSINESS_INFO.bankDetails.accountNumber}</b></p>
          <a href={BUSINESS_INFO.whatsappUrl} className="mt-3 inline-block rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-white">Send receipt on WhatsApp</a></div>
      </div>}

      {(section === "bookings" || section === "invoices") && <div className="mt-4 space-y-3">{bookings.map((b) => { const i = computeInvoice(b); return (
        <div key={b.id} className={card + " flex flex-wrap items-center gap-3"}>
          <div className="mr-auto"><p className="font-extrabold">{b.model_name} <span className="text-xs font-bold text-slate-400">{b.booking_number}</span></p>
            <p className="text-xs text-slate-500">{dt(b.pickup_at)} → {dt(b.return_at)} · <span className="font-bold capitalize">{b.status}</span></p></div>
          <div className="text-right text-sm"><p>Total <b>{formatLKR(i.total)}</b></p><p className={i.balance > 0 ? "font-bold text-brand-red" : "font-bold text-emerald-600"}>{i.balance > 0 ? `Due ${formatLKR(i.balance)}` : "Paid"}</p></div>
          <Link href={`/customer/invoice/${b.id}`} className="rounded-xl bg-brand-charcoal px-4 py-2 text-xs font-bold text-white">Invoice / PDF</Link></div>); })}
        {!bookings.length && <p className={card + " text-sm text-slate-500"}>No bookings yet.</p>}</div>}

      {section === "payments" && <div className="mt-4 overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Date</th><th className="px-3 py-2">Booking</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Method</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
        <tbody>{payments.map((p) => <tr key={p.id} className="border-t"><td className="px-3 py-2">{p.created_at.slice(0, 10)}</td><td className="px-3 py-2">{p.booking_number}</td><td className="px-3 py-2 capitalize">{p.kind}</td><td className="px-3 py-2 capitalize">{p.method}</td><td className="px-3 py-2 text-right font-bold">{formatLKR(p.amount_lkr)}</td></tr>)}
          {!payments.length && <tr><td colSpan={5} className="px-3 py-6 text-center text-slate-400">No payments yet</td></tr>}</tbody></table></div>}

      {section === "profile" && <div className={card + " mt-4 grid gap-2 text-sm sm:grid-cols-2"}>
        <p>Name: <b>{me.full_name}</b></p><p>NIC: <b>{me.nic}</b></p><p>Phone: <b>{me.phone}</b></p><p>Email: <b>{me.email || "—"}</b></p><p className="sm:col-span-2">Address: <b>{me.address || "—"}</b></p>
        <p className="text-xs text-slate-500 sm:col-span-2">To change your details, please contact us on WhatsApp.</p></div>}
    </div>
  );
}
