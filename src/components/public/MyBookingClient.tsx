"use client";
import { useState } from "react";
import Link from "next/link";
import { formatLKR } from "@/lib/utils";

type B = { booking_number: string; name: string; bike: string; status: string; plan: string; pickup_at: string; return_at: string; pickup_location: string; dropoff_location: string; plate: string | null; total: number; paid: number; deposit: number };
const ST: Record<string, [string, string]> = { pending: ["Request received — we will confirm by phone", "bg-amber-100 text-amber-800"], approved: ["Confirmed — bike reserved", "bg-emerald-100 text-emerald-800"],
  active: ["Rental in progress", "bg-blue-100 text-blue-800"], returned: ["Returned", "bg-slate-100 text-slate-700"], completed: ["Completed", "bg-slate-100 text-slate-700"], cancelled: ["Cancelled", "bg-red-100 text-red-700"] };
const dt = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export function MyBookingClient({ initialNo = "" }: { initialNo?: string }) {
  const [no, setNo] = useState(initialNo); const [phone, setPhone] = useState(""); const [b, setB] = useState<B | null>(null); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function find(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setB(null);
    const r = await fetch(`/api/bookings/lookup?no=${encodeURIComponent(no.trim())}&phone=${encodeURIComponent(phone)}`); const d = await r.json(); setBusy(false);
    r.ok ? setB(d.booking) : setMsg(d.error);
  }
  const inp = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-base";
  return (
    <div className="mt-6 space-y-4">
      <form onSubmit={find} className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm">
        <label className="block text-xs font-bold uppercase text-slate-600">Booking number<input className={inp + " font-mono uppercase"} placeholder="BK-20270110-AB12C" value={no} onChange={(e) => setNo(e.target.value)} required /></label>
        <label className="block text-xs font-bold uppercase text-slate-600">Phone number<input className={inp} inputMode="tel" placeholder="077 123 4567" value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
        {msg && <p className="text-sm font-semibold text-brand-red">{msg}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-brand-red py-3 font-extrabold text-white disabled:opacity-50">{busy ? "Checking…" : "Find my booking"}</button>
      </form>
      {b && <div className="space-y-3 rounded-2xl border bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-2"><div><p className="font-mono text-sm font-bold text-brand-red">{b.booking_number}</p><p className="text-lg font-extrabold">{b.bike}</p></div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${(ST[b.status] || ST.pending)[1]}`}>{(ST[b.status] || [b.status])[0]}</span></div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs font-bold uppercase text-slate-400">Pickup</dt><dd className="font-semibold">{dt(b.pickup_at)}</dd><dd className="text-xs text-slate-500">{b.pickup_location}</dd></div>
          <div><dt className="text-xs font-bold uppercase text-slate-400">Return</dt><dd className="font-semibold">{dt(b.return_at)}</dd><dd className="text-xs text-slate-500">{b.dropoff_location}</dd></div>
          {b.plate && <div><dt className="text-xs font-bold uppercase text-slate-400">Bike number</dt><dd className="font-mono font-bold">{b.plate}</dd></div>}
          <div><dt className="text-xs font-bold uppercase text-slate-400">Plan</dt><dd className="font-semibold capitalize">{b.plan}</dd></div>
          <div><dt className="text-xs font-bold uppercase text-slate-400">Estimated rental</dt><dd className="font-semibold">{formatLKR(b.total)}</dd></div>
          <div><dt className="text-xs font-bold uppercase text-slate-400">Paid</dt><dd className="font-semibold">{formatLKR(b.paid)}</dd></div>
        </dl>
        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">Bring your documents on pickup day. Once confirmed, cancellations, refunds and changes are not permitted. Questions? Call <a href="tel:+94774578474" className="font-bold text-brand-red">077 457 8474</a>.</p>
      </div>}
      <p className="text-center text-sm text-slate-500">No booking yet? <Link href="/booking" className="font-bold text-brand-red">Book a bike</Link></p>
    </div>
  );
}
