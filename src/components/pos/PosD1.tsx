"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Search, CheckCircle2 } from "lucide-react";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { formatLKR, cutoutSrc } from "@/lib/utils";
import { PosManage } from "./PosManage";
import { PartsSale } from "./PartsSale";
import { OtpGate } from "@/components/admin/OtpGate";
import type { PublicBikeModel } from "@/types/database";

const local = (d: Date) => new Date(d.getTime() + 5.5 * 3.6e6).toISOString().slice(0, 16);
const iso = (v: string) => new Date(v + ":00+05:30").toISOString();
const PLAN_H = { daily: 24, weekly: 168, monthly: 720 } as const;

export function PosD1() {
  const [bikes, setBikes] = useState<PublicBikeModel[]>([]); const [bike, setBike] = useState<PublicBikeModel | null>(null);
  const [plan, setPlan] = useState<keyof typeof PLAN_H>("daily"); const [units, setUnits] = useState(1);
  const [start, setStart] = useState(local(new Date()));
  const [c, setC] = useState({ full_name: "", phone: "", nic: "" }); const [custId, setCustId] = useState<string | null>(null); const [otpId, setOtpId] = useState<string | null>(null); const [otpTrig, setOtpTrig] = useState(0); const pending = useRef(false); const [lookup, setLookup] = useState("");
  const [advance, setAdvance] = useState(""); const [method, setMethod] = useState("cash"); const [odo, setOdo] = useState("");
  const [msg, setMsg] = useState(""); const [done, setDone] = useState<{ id: string; booking_number: string; total: number; balance: number; customer_id?: string | null } | null>(null); const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [mode, setMode] = useState<"new" | "return" | "extend" | "parts">("new"); const [plate, setPlate] = useState("");
  useEffect(() => { fetch("/api/pos").then(async (r) => { const d = await r.json(); r.ok ? setBikes(d.bikes) : setMsg(d.error); }); }, []);
  const end = useMemo(() => local(new Date(new Date(iso(start)).getTime() + PLAN_H[plan] * units * 3.6e6)), [start, plan, units]);
  const quote = bike ? computeInvoice({ rental_plan: plan, pickup_at: iso(start), return_at: iso(end), daily_rate_lkr: bike.daily_rate_lkr, weekly_rate_lkr: bike.weekly_rate_lkr, monthly_rate_lkr: bike.monthly_rate_lkr,
    deposit_lkr: bike.deposit_lkr, extra_days: 0, odometer_in: null, odometer_out: null, late_fee_lkr: 0, fuel_charge_lkr: 0, damage_charge_lkr: 0, discount_lkr: 0, paid_lkr: Number(advance) || 0 } as unknown as BookingRow) : null;

  async function find() {
    const r = await fetch(`/api/pos?lookup=${encodeURIComponent(lookup)}`); const d = await r.json();
    if (d.customer) { setCustId(d.customer.id); setC({ full_name: d.customer.full_name, phone: d.customer.phone, nic: d.customer.nic || "" }); setMsg("Returning customer loaded ✓"); } else { setCustId(null); setC({ ...c, nic: /^\d/.test(lookup) && lookup.length > 9 ? lookup : c.nic }); setMsg("New customer — enter details"); }
  }
  async function submit(otpOverride?: string) {
    if (!bike) return setMsg("Select a bike"); setBusy(true); setMsg("");
    const r = await fetch("/api/pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...c, model_id: bike.id, plan, pickup_at: iso(start), return_at: iso(end), advance, method, odometer_out: odo, unit_plate: plate, otp_id: otpOverride ?? otpId, idempotency_key: key }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { if (/OTP/i.test(d.error)) { pending.current = true; setOtpTrig((t) => t + 1); return setMsg("OTP sent — enter the customer's code"); } return setMsg(d.error); }
    setDone(d);
  }
  const reset = () => { setDone(null); setBike(null); setC({ full_name: "", phone: "", nic: "" }); setAdvance(""); setOdo(""); setPlate(""); setLookup(""); setCustId(null); setKey(crypto.randomUUID()); setMsg(""); };
  const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base";

  if (done) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4"><div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-xl">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><h2 className="mt-2 text-xl font-extrabold">Rental started</h2><p className="text-sm text-slate-500">{done.booking_number}</p>
      <div className="my-4 grid grid-cols-2 gap-2 text-sm"><div className="rounded-xl bg-slate-50 p-3">Total<br /><b>{formatLKR(done.total)}</b></div><div className="rounded-xl bg-red-50 p-3">Balance<br /><b className="text-brand-red">{formatLKR(done.balance)}</b></div></div>
      <a href={`/admin/invoice/${done.id}?print=1`} target="_blank" rel="noreferrer" className="block rounded-xl bg-brand-charcoal py-3 font-bold text-white">🖨 Print receipt (A4)</a>
      <a href={`/pos/docs?booking=${done.id}&auto=1`} target="_blank" rel="noreferrer" className="mt-2 block rounded-xl border py-3 font-bold">🖨 Print customer ID documents</a>
      <Link href={`/admin/invoice/${done.id}`} className="mt-2 block rounded-xl border py-3 font-bold">Open invoice / WhatsApp</Link>
      <button onClick={reset} className="mt-2 w-full rounded-xl bg-brand-red py-3 font-bold text-white">New sale</button></div></div>);

  return (
    <div className="min-h-screen bg-slate-100 pb-28 lg:pb-6">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-brand-charcoal px-4 py-3 text-white">
        <Link href="/erp" className="rounded-lg bg-white/10 p-2"><ArrowLeft className="h-5 w-5" /></Link><h1 className="text-lg font-extrabold">Rental POS</h1>
        <span className="ml-auto hidden text-xs text-slate-300 sm:inline">{msg}</span></header>
      <div className="sticky top-[60px] z-10 grid grid-cols-2 gap-1 border-b bg-white p-2 sm:grid-cols-4">{([["new", "➕ New rental"], ["return", "↩️ Return bike"], ["extend", "⏱️ Extend / Pay"], ["parts", "🛒 Parts sale"]] as const).map(([k, l]) =>
        <button key={k} onClick={() => setMode(k)} className={`rounded-xl py-2.5 text-sm font-extrabold ${mode === k ? "bg-brand-red text-white" : "bg-slate-100 text-slate-600"}`}>{l}</button>)}</div>
      {mode === "parts" ? <div className="mx-auto max-w-7xl p-3 sm:p-4"><PartsSale /></div> : mode !== "new" ? <div className="mx-auto max-w-7xl p-3 sm:p-4"><PosManage key={mode} mode={mode} /></div> : <>
      <div className="mx-auto grid max-w-7xl gap-4 p-3 sm:p-4 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">1. Choose bike</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{bikes.map((m) => (
            <button key={m.id} disabled={m.available_quantity <= 0} onClick={() => setBike(m)}
              className={`rounded-2xl border-2 bg-white p-3 text-left transition active:scale-[.98] disabled:opacity-40 ${bike?.id === m.id ? "border-brand-red shadow-lg" : "border-transparent"}`}>
              <div className="relative h-24 w-full"><Image src={cutoutSrc(m.image_url)} alt={m.name} fill sizes="200px" className="object-contain" /></div>
              <p className="mt-2 text-sm font-extrabold leading-tight">{m.name}</p><p className="text-xs font-bold text-brand-red">{formatLKR(m.daily_rate_lkr)}/day</p>
              <p className={`text-[11px] font-bold ${m.available_quantity > 0 ? "text-emerald-600" : "text-slate-400"}`}>{m.available_quantity} available</p></button>))}</div>
          <h2 className="mb-2 mt-5 text-sm font-extrabold uppercase text-slate-500">2. Customer</h2>
          <div className="space-y-2 rounded-2xl bg-white p-3">
            <div className="flex gap-2"><input className={inp} placeholder="Search NIC or phone" value={lookup} onChange={(e) => setLookup(e.target.value)} />
              <button onClick={find} className="rounded-xl bg-brand-charcoal px-4 text-white"><Search className="h-5 w-5" /></button></div>
            <div className="grid gap-2 sm:grid-cols-3"><input className={inp} placeholder="Full name" value={c.full_name} onChange={(e) => setC({ ...c, full_name: e.target.value })} />
              <input className={inp} inputMode="tel" placeholder="Phone" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
              <input className={inp} placeholder="NIC / Passport" value={c.nic} onChange={(e) => setC({ ...c, nic: e.target.value })} /></div>
            <OtpGate phone={c.phone} purpose="rental_bill" trigger={otpTrig} onChange={(id) => { setOtpId(id); if (id && pending.current) { pending.current = false; submit(id); } }} />
            {custId && <a href={`/pos/docs?customer=${custId}&auto=1`} target="_blank" rel="noreferrer" className="block rounded-xl border-2 border-dashed py-2.5 text-center text-sm font-bold text-slate-700">🖨 Print this customer&apos;s ID documents</a>}</div>
        </section>
        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl bg-white p-4">
            <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">3. Plan & payment</h2>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">{(["daily", "weekly", "monthly"] as const).map((p) =>
              <button key={p} onClick={() => setPlan(p)} className={`rounded-lg py-2.5 text-sm font-bold capitalize ${plan === p ? "bg-white text-brand-red shadow" : "text-slate-500"}`}>{p}</button>)}</div>
            <div className="mt-3 flex items-center justify-between"><span className="text-sm font-bold">Quantity ({plan === "daily" ? "days" : plan === "weekly" ? "weeks" : "months"})</span>
              <div className="flex items-center gap-2"><button onClick={() => setUnits(Math.max(1, units - 1))} className="h-11 w-11 rounded-xl bg-slate-100 text-xl font-bold">−</button>
                <span className="w-6 text-center text-lg font-extrabold">{units}</span><button onClick={() => setUnits(units + 1)} className="h-11 w-11 rounded-xl bg-slate-100 text-xl font-bold">+</button></div></div>
            <label className="mt-3 block text-xs font-bold text-slate-500">Pickup<input type="datetime-local" className={inp} value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <p className="mt-1 text-xs text-slate-500">Return by: <b>{end.replace("T", " ")}</b></p>
            <label className="mt-3 block text-xs font-bold text-slate-500">Number plate<input className={inp + " uppercase"} placeholder="e.g. BFC 1234" value={plate} onChange={(e) => setPlate(e.target.value)} /></label>
            <label className="mt-3 block text-xs font-bold text-slate-500">Odometer at handover (km)<input inputMode="numeric" className={inp} value={odo} onChange={(e) => setOdo(e.target.value.replace(/\D/g, ""))} /></label>
            <label className="mt-3 block text-xs font-bold text-slate-500">Advance received (Rs)<input inputMode="numeric" className={inp} value={advance} onChange={(e) => setAdvance(e.target.value.replace(/\D/g, ""))} /></label>
            <div className="mt-2 grid grid-cols-3 gap-1">{["cash", "bank transfer", "card"].map((m) => <button key={m} onClick={() => setMethod(m)} className={`rounded-lg border py-2 text-xs font-bold capitalize ${method === m ? "border-brand-red bg-red-50 text-brand-red" : ""}`}>{m}</button>)}</div>
          </div>
          {quote && <div className="rounded-2xl bg-brand-charcoal p-4 text-sm text-white">
            <div className="flex justify-between"><span>{bike!.name} × {units}</span><span>{formatLKR(quote.total)}</span></div>
            <div className="flex justify-between text-slate-300"><span>Mileage allowance</span><span>{quote.allowanceKm} km</span></div>
            <div className="flex justify-between text-slate-300"><span>Refundable deposit</span><span>{formatLKR(quote.deposit)}</span></div>
            <div className="mt-2 flex justify-between border-t border-white/20 pt-2 text-lg font-extrabold"><span>Balance</span><span>{formatLKR(quote.balance)}</span></div></div>}
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white p-3 lg:static lg:mx-auto lg:max-w-7xl lg:border-0 lg:bg-transparent lg:px-4">
        <button disabled={busy || !bike || !c.full_name || !c.phone} onClick={() => submit()} className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white shadow-lg disabled:opacity-40 lg:ml-auto lg:block lg:w-[380px]">
          {busy ? "Saving…" : `Start rental${quote ? " · " + formatLKR(quote.total) : ""}`}</button></div></>}
    </div>
  );
}
