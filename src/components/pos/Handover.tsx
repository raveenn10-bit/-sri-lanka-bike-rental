"use client";
import { PlatePick } from "./PlatePick";
import { PriceEdit, agreedTotal, type Price } from "./PriceEdit";
import { usePlanInfo } from "@/lib/usePlanInfo";
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { OtpGate } from "@/components/admin/OtpGate";
import { MembersManager } from "@/components/admin/MembersManager";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { formatLKR } from "@/lib/utils";

type Cust = { id: string; full_name: string; phone: string; nic?: string; customer_type?: string; is_banned?: number; ban_reason?: string };
type Docs = { foreign: boolean; count: number; passportLicence: boolean };
type Done = { id: string; total: number; balance: number; paid: number; received: number; lines: { label: string; amount: number }[]; status: string };

/** Turn a confirmed booking into an active rental: link/register customer, documents check, agreed amounts, OTP, start. */
export function Handover({ booking, onStarted }: { booking: BookingRow & { customer_id?: string | null }; onStarted: (d: Done) => void }) {
  const [cust, setCust] = useState<Cust | null>(null); const [docs, setDocs] = useState<Docs | null>(null); const [looked, setLooked] = useState(false);
  const { helmetRate } = usePlanInfo();
  const [lookup, setLookup] = useState(""); const [register, setRegister] = useState(false);
  const [f, setF] = useState({ unit_plate: booking.unit_plate || "", odometer_out: "", helmets_out: "1", extra_helmet_rate: "", deposit: booking.deposit_lkr && ![10000, 30000].includes(booking.deposit_lkr) ? String(booking.deposit_lkr) : "", late_rate: "3000", discount_pct: "", discount_lkr: "", amount: "", method: "cash" });
  const [price, setPrice] = useState<Price>({ rate: "", total: Number(booking.rental_override_lkr) ? String(booking.rental_override_lkr) : "" });
  const normal = computeInvoice({ ...booking, rental_override_lkr: null }); const agreed = agreedTotal(price, normal.units);
  const [override, setOverride] = useState(false); const [otp, setOtp] = useState<string | null>(null); const [otpTrig, setOtpTrig] = useState(0);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const find = useCallback(async (q: string) => {
    if (!q) return;
    const r = await fetch(`/api/pos?lookup=${encodeURIComponent(q)}`); const d = await r.json();
    setCust(d.customer); setDocs(d.docs); setLooked(true); setOverride(false); setOtp(null);
  }, []);
  useEffect(() => { find(booking.customer_phone || ""); }, [booking.id, booking.customer_phone, find]);
  const total = computeInvoice({ ...booking, helmets_out: f.helmets_out === "" ? 1 : Number(f.helmets_out), extra_helmet_rate_lkr: f.extra_helmet_rate === "" ? helmetRate : Number(f.extra_helmet_rate), rental_override_lkr: Number(agreed) || null,
    discount_pct: f.discount_pct === "" ? booking.discount_pct : Number(f.discount_pct), discount_lkr: f.discount_lkr === "" ? booking.discount_lkr : Number(f.discount_lkr) });
  const foreign = cust?.customer_type === "foreign";
  const needOverride = !!docs && docs.count < 3 && foreign && docs.passportLicence;
  const docsOk = !!docs && (docs.count >= 3 || (needOverride && override));

  async function start() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/pos", { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: booking.id, action: "start", customer_id: cust?.id, foreign_override: override ? "1" : "", otp_id: otp, ...f, rental_override: agreed || "0" }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { if (/OTP/i.test(d.error)) { setOtpTrig((t) => t + 1); return setMsg("The verification has expired — a new code was sent to the customer"); } return setMsg(d.error); }
    onStarted(d);
  }
  const inp = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm";
  const lbl = "text-xs font-bold text-slate-500";
  return (
    <div className="space-y-3 rounded-2xl bg-white p-3">
      <p className="text-sm font-extrabold">Hand over & start rental</p>

      {/* Step 1: customer */}
      <div className="rounded-xl border p-3">
        <p className={lbl}>1. Customer & documents</p>
        {!looked ? <p className="mt-1 text-xs text-slate-400">Checking…</p> : cust ? <div className={`mt-1 rounded-lg p-2 text-sm ${cust.is_banned ? "bg-red-100" : "bg-slate-50"}`}>
            <p className="font-bold">{cust.full_name} <span className="rounded bg-slate-800 px-1.5 text-[10px] uppercase text-white">{foreign ? "Foreign" : "Local"}</span></p>
            <p className="text-xs text-slate-500">{cust.phone} · {cust.nic || "—"}</p>
            {cust.is_banned ? <p className="text-xs font-bold text-brand-red">Blacklisted: {cust.ban_reason}</p> : null}
            {docs && <p className={`mt-1 text-xs font-bold ${docs.count >= 3 ? "text-emerald-700" : "text-amber-700"}`}>Documents: {docs.count} {docs.count >= 3 ? "✓" : foreign ? (docs.passportLicence ? "(passport + licence)" : "— passport & licence missing") : "— needs 3 minimum"}</p>}
            {needOverride && <label className="mt-2 flex items-start gap-2 text-xs font-bold text-amber-900"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={override} onChange={(e) => setOverride(e.target.checked)} />Authorised override: foreign customer with passport + licence only</label>}
            {docs && !docsOk && !needOverride && <button type="button" onClick={() => setRegister(true)} className="mt-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white">📎 Add documents</button>}
          </div>
          : <div className="mt-1 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">No registered customer with phone {booking.customer_phone}. Register them with their documents, or search by NIC/phone.</div>}
        <div className="mt-2 flex gap-2"><input className={inp + " mt-0"} placeholder="Search NIC / phone" value={lookup} onChange={(e) => setLookup(e.target.value)} />
          <button type="button" onClick={() => find(lookup)} className="shrink-0 rounded-xl bg-slate-900 px-3 text-sm font-bold text-white">Find</button></div>
        {!cust && <button type="button" onClick={() => setRegister(true)} className="mt-2 w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white">👤 Register customer & documents</button>}
      </div>

      {/* Step 2: bike & agreed amounts (locked once started) */}
      <div className="rounded-xl border p-3">
        <p className={lbl}>2. Bike & agreed amounts <span className="font-normal">(after start only the Admin can change them)</span></p>
        <div className="my-2"><PriceEdit plan={booking.rental_plan} base={normal.rate} units={normal.units} value={price} onChange={setPrice} /></div>
        <div className="mb-2"><PlatePick modelId={booking.model_id} value={f.unit_plate} onPick={(p) => setF({ ...f, unit_plate: p })} /></div>
        <div className="grid grid-cols-2 gap-2">
          <label className={lbl}>Plate no.<input className={inp + " uppercase"} value={f.unit_plate} onChange={(e) => setF({ ...f, unit_plate: e.target.value })} /></label>
          <label className={lbl}>Odometer (km)<input inputMode="numeric" className={inp} value={f.odometer_out} onChange={(e) => setF({ ...f, odometer_out: e.target.value.replace(/\D/g, "") })} /></label>
          {([["helmets_out", "Helmets issued (1 free)"], ["extra_helmet_rate", "Extra helmet Rs / day each"], ["deposit", `Deposit (${foreign ? "30,000" : "10,000"})`], ["late_rate", "Late fee / 24h"], ["discount_pct", "Discount %"], ["discount_lkr", "Discount Rs"], ["amount", "Payment now (Rs)"]] as const).map(([k, l]) =>
            <label key={k} className={lbl}>{l}<input inputMode="numeric" className={inp} placeholder={k === "deposit" ? (foreign ? "30000" : "10000") : k === "extra_helmet_rate" ? String(helmetRate) : ""} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") })} /></label>)}
          <label className={lbl}>Method<select className={inp} value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="card">Card</option></select></label>
        </div>
        {<p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">{total.lines.map((l) => <span key={l.label} className="flex justify-between"><span>{l.label}</span><b>{formatLKR(l.amount)}</b></span>)}<span className="mt-1 flex justify-between border-t pt-1 text-sm font-extrabold text-slate-900"><span>Total</span><span>{formatLKR(total.total)}</span></span></p>}
      </div>

      {/* Step 3: verify & start */}
      {cust && !cust.is_banned && docsOk && <OtpGate key={cust.id} phone={cust.phone} purpose="rental_start" trigger={otpTrig} onChange={setOtp} />}
      {msg && <p className="rounded-xl bg-red-50 p-2 text-sm font-bold text-brand-red">{msg}</p>}
      <button disabled={busy || !cust || !!cust.is_banned || !docsOk} onClick={start} className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white disabled:opacity-40">{busy ? "Starting…" : "Hand over bike — start rental"}</button>

      {register && <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-2 sm:p-6" onClick={() => setRegister(false)}>
        <div className="mx-auto max-w-3xl rounded-2xl bg-slate-100 p-3" onClick={(e) => e.stopPropagation()}>
          <div className="mb-2 flex items-center justify-between"><p className="font-extrabold">Register / update customer</p><button onClick={() => setRegister(false)} className="rounded-full bg-white p-2" aria-label="Close"><X className="h-5 w-5" /></button></div>
          <MembersManager prefill={cust ? (cust as unknown as Record<string, string>) : { full_name: booking.customer_name || "", phone: booking.customer_phone || "" }} onSaved={() => { setRegister(false); find(cust?.phone || booking.customer_phone || ""); }} />
        </div></div>}
    </div>
  );
}
