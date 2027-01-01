"use client";
import { PlatePick } from "./PlatePick";
import { usePlanInfo } from "@/lib/usePlanInfo";
import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Search, CheckCircle2 } from "lucide-react";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { formatLKR, cutoutSrc } from "@/lib/utils";
import { PosManage } from "./PosManage";
import { Workshop } from "./Workshop";
import { OtpGate } from "@/components/admin/OtpGate";
import { MembersManager } from "@/components/admin/MembersManager";
import { ReturnsDue } from "@/components/admin/ReturnsDue";
import { SessionGuard } from "@/components/admin/SessionGuard";
import type { PublicBikeModel } from "@/types/database";
import { NO_PRICE, PriceEdit, agreedTotal, onUnitsChange, type Price } from "./PriceEdit";

const local = (d: Date) => new Date(d.getTime() + 5.5 * 3.6e6).toISOString().slice(0, 16);
const iso = (v: string) => new Date(v + ":00+05:30").toISOString();
const PLAN_H = { daily: 24, weekly: 168, monthly: 720 } as const;

export function PosD1() {
  const { helmetRate, plans, kms } = usePlanInfo();
  const [bikes, setBikes] = useState<PublicBikeModel[]>([]); const [bike, setBike] = useState<PublicBikeModel | null>(null);
  const [plan, setPlan] = useState<keyof typeof PLAN_H>("daily"); const [units, setUnits] = useState(1);
  const [start, setStart] = useState(local(new Date()));
  const [c, setC] = useState({ full_name: "", phone: "", nic: "" }); const [custId, setCustId] = useState<string | null>(null); const [otpId, setOtpId] = useState<string | null>(null); const [otpTrig, setOtpTrig] = useState(0); const pending = useRef(false); const [lookup, setLookup] = useState("");
  const [advance, setAdvance] = useState(""); const [method, setMethod] = useState("cash"); const [odo, setOdo] = useState("");
  const [msg, setMsg] = useState(""); const [done, setDone] = useState<{ id: string; booking_number: string; total: number; balance: number; customer_id?: string | null; status?: string } | null>(null); const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [mode, setMode] = useState<"new" | "return" | "extend" | "parts" | "customers" | "due">("new"); const [openId, setOpenId] = useState(""); const [plate, setPlate] = useState("");
  type Loc = { id: string; name: string; pickup_charge_lkr: number; dropoff_charge_lkr: number };
  const [locs, setLocs] = useState<Loc[]>([]); const [pick, setPick] = useState("office"); const [drop, setDrop] = useState("office");
  const [cust, setCust] = useState<{ customer_type?: string; is_banned?: number; ban_reason?: string; photo_key?: string } | null>(null);
  const [docs, setDocs] = useState<{ foreign: boolean; count: number; passportLicence: boolean } | null>(null); const [ratings, setRatings] = useState<{ rating: number; booking_number: string }[]>([]);
  const [x, setX] = useState({ helmets_out: "1", extra_helmet_rate: "", late_rate: "3000", deposit: "", discount_pct: "", discount_lkr: "" });
  const [price, setPrice] = useState<Price>(NO_PRICE);
  const [override, setOverride] = useState(false); const [terms, setTerms] = useState(false); const [tick, setTick] = useState(0);
  useEffect(() => { const id = new URLSearchParams(location.search).get("return"); if (id) { setOpenId(id); setMode("return"); history.replaceState(null, "", "/pos"); } }, []);
  useEffect(() => { fetch("/api/pos").then(async (r) => { const d = await r.json(); if (r.ok) { setBikes(d.bikes); setLocs(d.locations || []); setBike((b) => (b ? d.bikes.find((k: PublicBikeModel) => k.id === b.id) || null : b)); } else setMsg(d.error); }); }, [tick, mode]);
  // Bikes added or changed in another tab or phone appear as soon as this page is looked at again
  useEffect(() => { const v = () => { if (document.visibilityState === "visible") setTick((t) => t + 1); }; document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, []);
  const end = useMemo(() => local(new Date(new Date(iso(start)).getTime() + PLAN_H[plan] * units * 3.6e6)), [start, plan, units]);
  // Bikes really free for the chosen dates (confirmed bookings and rentals both hold a bike)
  type Holder = { id: string; model_id: string; booking_number: string; customer_name: string; customer_phone: string; unit_plate: string | null; status: string; pickup_at: string; return_at: string };
  const [avail, setAvail] = useState<{ free: Record<string, number>; total: Record<string, number>; holders: Holder[] } | null>(null);
  useEffect(() => {
    if (mode !== "new" || done || !start) return; let live = true;
    const t = setTimeout(() => fetch(`/api/pos/bookings?from=${encodeURIComponent(start)}&to=${encodeURIComponent(end)}`).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (live) setAvail(d ? { free: Object.fromEntries(d.models.map((m: { id: string; free: number }) => [m.id, m.free])), total: Object.fromEntries(d.models.map((m: { id: string; available_quantity: number }) => [m.id, m.available_quantity])), holders: d.holders || [] } : null); }), 250);
    return () => { live = false; clearTimeout(t); };
  }, [start, end, mode, done, tick]);
  const freeOf = (id: string) => (avail ? avail.free[id] ?? 0 : null);
  const holders = bike && avail ? avail.holders.filter((h) => h.model_id === bike.id) : [];
  const full = !!bike && freeOf(bike.id) === 0;
  const own = c.phone ? holders.find((h) => h.status === "approved" && h.customer_phone === c.phone) : undefined;
  const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
  const foreign = cust?.customer_type === "foreign";
  const deposit = x.deposit !== "" ? Number(x.deposit) : foreign ? 30000 : 10000;
  const lp = locs.find((l) => l.id === pick), ld = locs.find((l) => l.id === drop);
  const future = new Date(iso(start)).getTime() > Date.now() + 30 * 60e3;
  const quote = bike ? computeInvoice({ rental_plan: plan, plan_km: kms[plan as "daily"], pickup_at: iso(start), return_at: iso(end), daily_rate_lkr: bike.daily_rate_lkr, weekly_rate_lkr: bike.weekly_rate_lkr, monthly_rate_lkr: bike.monthly_rate_lkr,
    deposit_lkr: deposit, extra_days: 0, odometer_in: null, odometer_out: null, late_fee_lkr: 0, fuel_charge_lkr: 0, damage_charge_lkr: 0, discount_lkr: Number(x.discount_lkr) || 0, discount_pct: Number(x.discount_pct) || 0,
    helmets_out: x.helmets_out === "" ? 1 : Number(x.helmets_out), extra_helmet_rate_lkr: x.extra_helmet_rate === "" ? helmetRate : Number(x.extra_helmet_rate), rental_override_lkr: Number(agreedTotal(price, units)) || null, location_charge_lkr: (lp?.pickup_charge_lkr || 0) + (ld?.dropoff_charge_lkr || 0), paid_lkr: Number(advance) || 0 } as unknown as BookingRow) : null;

  async function find() {
    const r = await fetch(`/api/pos?lookup=${encodeURIComponent(lookup)}`); const d = await r.json();
    if (d.customer) { setCustId(d.customer.id); setCust(d.customer); setDocs(d.docs); setRatings(d.ratings || []); setOverride(false); setC({ full_name: d.customer.full_name, phone: d.customer.phone, nic: d.customer.nic || "" }); setMsg("Customer loaded ✓"); }
    else { setCustId(null); setCust(null); setDocs(null); setRatings([]); setC({ full_name: "", phone: "", nic: "" }); setMsg("Not registered — use the 👤 Customers tab to register with documents"); }
  }
  async function submit(otpOverride?: string) {
    if (!bike) return setMsg("Select a bike"); setBusy(true); setMsg("");
    const r = await fetch("/api/pos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...c, ...x, rental_override: agreedTotal(price, units), customer_id: custId, pickup_location: pick, dropoff_location: drop, foreign_override: override ? "1" : "", accept_terms: terms ? "1" : "", model_id: bike.id, plan, pickup_at: iso(start), return_at: iso(end), advance, method, odometer_out: odo, unit_plate: plate, otp_id: otpOverride ?? otpId, idempotency_key: key }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { if (/OTP/i.test(d.error)) { pending.current = true; setOtpTrig((t) => t + 1); return setMsg("Customer verification needed — enter the 6-digit code sent to the customer"); } setTick((t) => t + 1); return setMsg(d.error); }
    setDone(d);
  }
  const reset = () => { setStart(local(new Date())); setTick((t) => t + 1); setOtpId(null); pending.current = false; setDone(null); setBike(null); setPrice(NO_PRICE); setC({ full_name: "", phone: "", nic: "" }); setAdvance(""); setOdo(""); setPlate(""); setLookup(""); setCustId(null); setCust(null); setDocs(null); setRatings([]); setOverride(false); setTerms(false); setPick("office"); setDrop("office"); setX({ helmets_out: "1", extra_helmet_rate: "", late_rate: "3000", deposit: "", discount_pct: "", discount_lkr: "" }); setKey(crypto.randomUUID()); setMsg(""); };
  const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base";

  if (done) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4"><div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-xl">
      <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><h2 className="mt-2 text-xl font-extrabold">{done.status === "approved" ? "Booking confirmed — bike reserved" : "Rental started"}</h2><p className="text-sm text-slate-500">{done.booking_number}</p>
      <div className="my-4 grid grid-cols-2 gap-2 text-sm"><div className="rounded-xl bg-slate-50 p-3">Total<br /><b>{formatLKR(done.total)}</b></div><div className="rounded-xl bg-red-50 p-3">Balance<br /><b className="text-brand-red">{formatLKR(done.balance)}</b></div></div>
      <a href={`/admin/invoice/${done.id}?print=1`} target="_blank" rel="noreferrer" className="block rounded-xl bg-brand-charcoal py-3 font-bold text-white">🖨 Print receipt (A4)</a>
      <a href={`/pos/docs?booking=${done.id}&auto=1`} target="_blank" rel="noreferrer" className="mt-2 block rounded-xl border py-3 font-bold">🖨 Print customer ID documents</a>
      <Link href={`/admin/invoice/${done.id}`} className="mt-2 block rounded-xl border py-3 font-bold">Open invoice / WhatsApp</Link>
      <button onClick={reset} className="mt-2 w-full rounded-xl bg-brand-red py-3 font-bold text-white">New sale</button></div></div>);

  return (
    <div className="min-h-screen bg-slate-100 pb-28 lg:pb-6">
      <SessionGuard />
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-brand-charcoal px-4 py-3 text-white">
        <Link href="/admin" className="rounded-lg bg-white/10 p-2"><ArrowLeft className="h-5 w-5" /></Link><h1 className="text-lg font-extrabold">Rental POS</h1>
        </header>
      <div className="sticky top-[60px] z-10 grid grid-cols-3 gap-1 border-b bg-white p-2 sm:grid-cols-6">{([["new", "➕ New rental"], ["due", "📅 Returns due"], ["return", "↩️ Return bike"], ["extend", "⏱️ Bookings / Extend / Pay"], ["customers", "👤 Customers"], ["parts", "🔧 Workshop"]] as const).map(([k, l]) =>
        <button key={k} onClick={() => { setOpenId(""); setMode(k); }} className={`rounded-xl py-2.5 text-sm font-extrabold ${mode === k ? "bg-brand-red text-white" : "bg-slate-100 text-slate-600"}`}>{l}</button>)}</div>
      {mode === "due" ? <div className="mx-auto max-w-7xl p-3 sm:p-4"><ReturnsDue onOpen={(id) => { setOpenId(id); setMode("return"); }} /></div> : mode === "parts" ? <div className="mx-auto max-w-7xl p-3 sm:p-4"><Workshop /></div> : mode === "customers" ? <div className="mx-auto max-w-7xl p-3 sm:p-4"><MembersManager /></div> : mode !== "new" ? <div className="mx-auto max-w-7xl p-3 sm:p-4"><PosManage key={mode + openId} mode={mode} openId={openId} /></div> : <>
      <div className="mx-auto grid max-w-7xl gap-4 p-3 sm:p-4 lg:grid-cols-[1fr_380px]">
        <section>
          <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">1. Choose bike</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{bikes.map((m) => (
            <button key={m.id} onClick={() => { if (m.id !== bike?.id) { setPrice(NO_PRICE); setPlate(""); } setBike(m); }}
              className={`rounded-2xl border-2 bg-white p-3 text-left transition active:scale-[.98] ${(freeOf(m.id) ?? m.available_quantity) <= 0 ? "opacity-60" : ""} ${bike?.id === m.id ? "border-brand-red shadow-lg" : "border-transparent"}`}>
              <div className="relative h-24 w-full"><Image src={cutoutSrc(m.image_url)} alt={m.name} fill sizes="200px" className="object-contain" /></div>
              <p className="mt-2 text-sm font-extrabold leading-tight">{m.name}</p><p className="text-xs font-bold text-brand-red">{formatLKR(m.daily_rate_lkr)}/day</p>
              <p className={`text-[11px] font-bold ${(freeOf(m.id) ?? 1) > 0 ? "text-emerald-600" : "text-brand-red"}`}>{freeOf(m.id) === null ? "Checking…" : freeOf(m.id)! > 0 ? `${freeOf(m.id)} free for these dates` : "Not free for these dates"}</p>
            {avail && avail.total[m.id] > 0 && (() => { const h = avail.holders.filter((k) => k.model_id === m.id), o = h.filter((k) => k.status === "active").length; return <p className="text-[11px] text-slate-500">{avail.total[m.id]} total{o ? ` · ${o} out` : ""}{h.length - o ? ` · ${h.length - o} booked` : ""}</p>; })()}</button>))}</div>
          {full && <div role="alert" className="mt-3 space-y-2 rounded-2xl border-2 border-brand-red bg-red-50 p-3 text-sm">
            <p className="font-extrabold text-brand-red">⚠️ No {bike!.name} is free from {when(iso(start))} to {when(iso(end))}</p>
            {holders.length > 0 ? <p className="text-xs font-bold text-slate-600">These rentals and bookings hold them:</p> : <p className="text-xs font-bold text-slate-600">No bikes of this model are set up. The Admin can change the quantity in Fleet → Bikes & prices.</p>}
            {holders.map((h) => <div key={h.id} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2"><div className="min-w-0"><p className="truncate font-bold">{h.customer_name} {h.unit_plate && <span className="rounded bg-yellow-300 px-1 text-xs font-extrabold">{h.unit_plate}</span>}</p>
              <p className="text-xs text-slate-500">{h.status === "active" ? `Out now — back ${when(h.return_at)}` : `Booked ${when(h.pickup_at)} → ${when(h.return_at)}`} · {h.booking_number}</p></div>
              {h.status === "approved" && <button onClick={() => { setOpenId(h.id); setMode("extend"); }} className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white">{own?.id === h.id ? "Hand over this" : "Open"}</button>}</div>)}
            <p className="text-xs text-slate-600">{own ? "This customer already has a booking — hand over that booking instead of starting a new rental." : "Choose another bike or shorter dates. A test or wrong booking can be deleted by the Admin in Admin → Rentals."}</p></div>}
          <h2 className="mb-2 mt-5 text-sm font-extrabold uppercase text-slate-500">2. Customer</h2>
          <div className="space-y-2 rounded-2xl bg-white p-3">
            <div className="flex gap-2"><input className={inp} placeholder="Search NIC or phone" value={lookup} onChange={(e) => setLookup(e.target.value)} />
              <button onClick={find} className="rounded-xl bg-brand-charcoal px-4 text-white"><Search className="h-5 w-5" /></button></div>
            {custId && cust ? <div className={`rounded-xl p-3 text-sm ${cust.is_banned ? "bg-red-100" : "bg-slate-50"}`}>
              <div className="flex flex-wrap items-center gap-2"><b className="text-base">{c.full_name}</b><span className="rounded-full bg-slate-800 px-2 text-xs font-bold uppercase text-white">{foreign ? "Foreign" : "Local"}</span>
                {cust.is_banned ? <span className="rounded-full bg-brand-red px-2 text-xs font-bold text-white">BANNED</span> : null}
                {ratings.length > 0 && <span className="text-xs font-bold text-amber-600">★ {(ratings.reduce((a, r) => a + r.rating, 0) / ratings.length).toFixed(1)} ({ratings.length})</span>}</div>
              <p className="text-xs text-slate-500">{c.phone} · {c.nic || "—"}</p>
              {cust.is_banned ? <p className="mt-1 text-xs font-bold text-brand-red">Banned: {cust.ban_reason}</p> : null}
              {docs && <p className={`mt-1 text-xs font-bold ${docs.count >= 3 ? "text-emerald-700" : "text-amber-700"}`}>Documents: {docs.count} {docs.count >= 3 ? "✓" : foreign ? (docs.passportLicence ? "(passport + licence)" : "— passport & licence missing") : "— needs 3 minimum"}</p>}
              {foreign && docs && docs.count < 3 && docs.passportLicence && <label className="mt-2 flex items-start gap-2 rounded-lg border-2 border-amber-300 bg-amber-50 p-2 text-xs font-bold text-amber-900"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={override} onChange={(e) => setOverride(e.target.checked)} />Authorised override: foreign customer — continue with passport + driving licence only (no guarantor / utility bill)</label>}
            </div> : <button onClick={() => setMode("customers")} className="w-full rounded-xl border-2 border-dashed py-3 text-sm font-bold text-slate-600">👤 Register a new customer (with documents)</button>}
            <OtpGate phone={c.phone} purpose="rental_bill" trigger={otpTrig} onChange={(id) => { setOtpId(id); if (id && pending.current) { pending.current = false; submit(id); } }} />
            {custId && <a href={`/pos/docs?customer=${custId}&auto=1`} target="_blank" rel="noreferrer" className="block rounded-xl border-2 border-dashed py-2.5 text-center text-sm font-bold text-slate-700">🖨 Print this customer&apos;s ID documents</a>}</div>
        </section>
        <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-2xl bg-white p-4">
            <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">3. Plan & payment</h2>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">{(["daily", "weekly", "monthly"] as const).map((p) =>
              <button key={p} onClick={() => { if (p !== plan) setPrice(NO_PRICE); setPlan(p); }} className={`rounded-lg py-2.5 text-sm font-bold capitalize ${plan === p ? "bg-white text-brand-red shadow" : "text-slate-500"}`}>{p}</button>)}</div>
            {!plans.includes(plan) && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-bold text-amber-800">This plan is hidden on the website.</p>}
            <div className="mt-3 flex items-center justify-between"><span className="text-sm font-bold">Quantity ({plan === "daily" ? "days" : plan === "weekly" ? "weeks" : "months"})</span>
              <div className="flex items-center gap-2"><button onClick={() => { setUnits(Math.max(1, units - 1)); setPrice(onUnitsChange); }} className="h-11 w-11 rounded-xl bg-slate-100 text-xl font-bold">−</button>
                <span className="w-6 text-center text-lg font-extrabold">{units}</span><button onClick={() => { setUnits(units + 1); setPrice(onUnitsChange); }} className="h-11 w-11 rounded-xl bg-slate-100 text-xl font-bold">+</button></div></div>
            {bike && <div className="mt-3"><PriceEdit plan={plan} base={plan === "weekly" ? bike.weekly_rate_lkr : plan === "monthly" ? bike.monthly_rate_lkr : bike.daily_rate_lkr} units={units} value={price} onChange={setPrice} /></div>}
            <label className="mt-3 block text-xs font-bold text-slate-500">Pickup<input type="datetime-local" className={inp} value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <p className="mt-1 text-xs text-slate-500">Return by: <b>{end.replace("T", " ")}</b></p>
            <label className="mt-3 block text-xs font-bold text-slate-500">Number plate<input className={inp + " uppercase"} placeholder="e.g. BFC 1234" value={plate} onChange={(e) => setPlate(e.target.value)} /></label>
            {bike && <PlatePick modelId={bike.id} value={plate} onPick={setPlate} />}
            <label className="mt-3 block text-xs font-bold text-slate-500">Odometer at handover (km)<input inputMode="numeric" className={inp} value={odo} onChange={(e) => setOdo(e.target.value.replace(/\D/g, ""))} /></label>
            <label className="mt-3 block text-xs font-bold text-slate-500">Advance received (Rs)<input inputMode="numeric" className={inp} value={advance} onChange={(e) => setAdvance(e.target.value.replace(/\D/g, ""))} /></label>
            <div className="mt-2 grid grid-cols-3 gap-1">{["cash", "bank transfer", "card"].map((m) => <button key={m} onClick={() => setMethod(m)} className={`rounded-lg border py-2 text-xs font-bold capitalize ${method === m ? "border-brand-red bg-red-50 text-brand-red" : ""}`}>{m}</button>)}</div>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">4. Location, helmets & agreed amounts</h2>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs font-bold text-slate-500">Pickup location<select className={inp} value={pick} onChange={(e) => setPick(e.target.value)}>{locs.map((l) => <option key={l.id} value={l.id}>{l.name}{l.pickup_charge_lkr ? ` (+${l.pickup_charge_lkr})` : ""}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-500">Drop-off location<select className={inp} value={drop} onChange={(e) => setDrop(e.target.value)}>{locs.map((l) => <option key={l.id} value={l.id}>{l.name}{l.dropoff_charge_lkr ? ` (+${l.dropoff_charge_lkr})` : ""}</option>)}</select></label>
              {([["helmets_out", "Helmets issued (1 free)"], ["extra_helmet_rate", "Extra helmet Rs / day each"], ["late_rate", "Late fee per 24h (Rs)"], ["deposit", `Security deposit (Rs) — ${foreign ? "30,000" : "10,000"}`], ["discount_pct", "Discount %"], ["discount_lkr", "Discount (Rs)"]] as const).map(([k, l]) =>
                <label key={k} className="text-xs font-bold text-slate-500">{l}<input inputMode="numeric" className={inp} value={x[k]} placeholder={k === "deposit" ? String(deposit) : k === "extra_helmet_rate" ? String(helmetRate) : ""} onChange={(e) => setX({ ...x, [k]: e.target.value.replace(/\D/g, "") })} /></label>)}
            </div>
            <p className="mt-2 text-[11px] text-slate-500">You can change the deposit here. Once the rental starts, only the Admin can change it.</p>
          </div>
          {future && <label className="flex items-start gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 p-3 text-sm font-bold text-amber-900"><input type="checkbox" className="mt-1 h-5 w-5" checked={terms} onChange={(e) => setTerms(e.target.checked)} />Future booking — customer accepts: “Once your booking is confirmed, cancellations, refunds and changes to the booking are not permitted.”</label>}
          {quote && <div className="rounded-2xl bg-brand-charcoal p-4 text-sm text-white">
            {quote.lines.map((l) => <div key={l.label} className="flex justify-between"><span>{l.label}</span><span>{formatLKR(l.amount)}</span></div>)}
            {quote.discount > 0 && <div className="flex justify-between text-emerald-300"><span>Discount</span><span>-{formatLKR(quote.discount)}</span></div>}
            <div className="flex justify-between font-bold"><span>Total</span><span>{formatLKR(quote.total)}</span></div>
            <div className="flex justify-between text-slate-300"><span>Mileage allowance</span><span>{quote.allowance}</span></div>
            <div className="flex justify-between text-slate-300"><span>Refundable deposit</span><span>{formatLKR(quote.deposit)}</span></div>
            <div className="mt-2 flex justify-between border-t border-white/20 pt-2 text-lg font-extrabold"><span>Balance</span><span>{formatLKR(quote.balance)}</span></div></div>}
        </aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white p-3 lg:static lg:mx-auto lg:max-w-7xl lg:border-0 lg:bg-transparent lg:px-4">
        {(msg || full) && <p role="status" className={`mb-2 rounded-xl p-3 text-sm font-bold lg:ml-auto lg:w-[380px] ${!full && /✓/.test(msg) ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-brand-red"}`}>{full ? `No ${bike!.name} is free for these dates — see the list under the bikes` : msg}</p>}
        <button disabled={busy || !bike || full || !custId || !!cust?.is_banned || (future && !terms)} onClick={() => submit()} className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white shadow-lg disabled:opacity-40 lg:ml-auto lg:block lg:w-[380px]">
          {busy ? "Saving…" : `${future ? "Confirm future booking" : "Start rental"}${quote ? " · " + formatLKR(quote.total) : ""}`}</button></div></>}
    </div>
  );
}
