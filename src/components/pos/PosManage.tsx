"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Search } from "lucide-react";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { formatLKR } from "@/lib/utils";
import { OtpGate } from "@/components/admin/OtpGate";

const dt = (s: string) => new Date(s).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });
export function PosManage({ mode }: { mode: "return" | "extend" }) {
  const [rows, setRows] = useState<BookingRow[]>([]); const [q, setQ] = useState(""); const [sel, setSel] = useState<BookingRow | null>(null);
  const [f, setF] = useState({ odometer_out: "", extra_km: "", odometer_in: "", fuel: "", damage: "", late: "", discount: "", amount: "", days: "1", method: "cash" });
  const [otpId, setOtpId] = useState<string | null>(null); const [otpTrig, setOtpTrig] = useState(0); const pending = useRef(false);
  const [msg, setMsg] = useState(""); const [done, setDone] = useState<{ id: string; total: number; balance: number; status: string; paid: number; received: number; lines: { label: string; amount: number }[]; usedKm: number | null; allowanceKm: number; customer_id: string | null } | null>(null); const [busy, setBusy] = useState(false);
  const load = () => fetch("/api/pos?active=1").then((r) => r.json()).then((d) => setRows(d.rentals || []));
  useEffect(() => { load(); }, []);
  const list = rows.filter((r) => (mode === "return" ? r.status === "active" : true)).filter((r) => !q || [r.customer_name, r.customer_phone, r.customer_nic, r.unit_plate, r.booking_number].join(" ").toLowerCase().includes(q.toLowerCase()));
  const n = (v: string) => Number(v) || 0;
  const preview = sel ? computeInvoice({ ...sel, ...(mode === "return" ? { odometer_out: sel.odometer_out ?? (f.odometer_out ? n(f.odometer_out) : null), extra_km_manual: f.extra_km ? n(f.extra_km) : sel.extra_km_manual, odometer_in: f.odometer_in ? n(f.odometer_in) : sel.odometer_in, fuel_charge_lkr: n(f.fuel), damage_charge_lkr: n(f.damage), late_fee_lkr: n(f.late), discount_lkr: n(f.discount) }
    : { extra_days: (sel.extra_days || 0) + n(f.days), return_at: new Date(new Date(sel.return_at).getTime() + n(f.days) * 864e5).toISOString() }), paid_lkr: (sel.paid_lkr || 0) + n(f.amount) }) : null;
  async function submit(action: "return" | "extend" | "pay", otpOverride?: string) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/pos", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sel!.id, action, otp_id: otpOverride ?? otpId, ...f }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) { if (/OTP/i.test(d.error)) { pending.current = true; setOtpTrig((t) => t + 1); return setMsg("OTP sent — enter the customer's code to complete"); } return setMsg(d.error); }
    setDone(d); load();
  }
  const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base";
  const reset = () => { setDone(null); setSel(null); setF({ odometer_out: "", extra_km: "", odometer_in: "", fuel: "", damage: "", late: "", discount: "", amount: "", days: "1", method: "cash" }); };

  if (done) return <div className="mx-auto max-w-md rounded-3xl bg-white p-6 text-center shadow-xl">
    <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><h2 className="mt-2 text-xl font-extrabold">Saved ({done.status})</h2>
    <div className="my-4 space-y-1 rounded-xl bg-slate-50 p-3 text-left text-sm">
      {done.lines.map((l) => <div key={l.label} className="flex justify-between"><span>{l.label}</span><span>{formatLKR(l.amount)}</span></div>)}
      {done.usedKm != null && <div className="flex justify-between text-xs text-slate-500"><span>Mileage used / allowed</span><span>{done.usedKm} / {done.allowanceKm} km</span></div>}
      <div className="flex justify-between border-t pt-1 font-extrabold"><span>Final total</span><span>{formatLKR(done.total)}</span></div>
      {done.received > 0 && <div className="flex justify-between text-emerald-700"><span>Received now</span><span>{formatLKR(done.received)}</span></div>}
      <div className="flex justify-between"><span>Total paid</span><span>{formatLKR(done.paid)}</span></div>
      <div className="flex justify-between text-lg font-extrabold text-brand-red"><span>Balance</span><span>{formatLKR(done.balance)}</span></div></div>
    <a href={`/admin/invoice/${done.id}?print=1`} target="_blank" rel="noreferrer" className="block rounded-xl bg-brand-charcoal py-3 font-bold text-white">🖨 Print final bill (A4)</a>
    <Link href={`/admin/invoice/${done.id}`} className="mt-2 block rounded-xl border py-3 font-bold">Open invoice / WhatsApp</Link>
    <button onClick={reset} className="mt-2 w-full rounded-xl bg-brand-red py-3 font-bold text-white">Done</button></div>;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
      <section>
        <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">1. Find the rental</h2>
        <div className="mb-3 flex items-center gap-2 rounded-xl border bg-white px-3"><Search className="h-5 w-5 text-slate-400" />
          <input className="w-full py-3 text-base outline-none" placeholder="Name, phone, NIC, plate or booking no." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="space-y-2">{list.map((r) => { const late = new Date(r.return_at) < new Date() && r.status === "active"; return (
          <button key={r.id} onClick={() => setSel(r)} className={`w-full rounded-2xl border-2 bg-white p-3 text-left ${sel?.id === r.id ? "border-brand-red" : "border-transparent"}`}>
            <div className="flex items-center justify-between"><b>{r.customer_name}</b><span className={`rounded-full px-2 text-xs font-bold ${late ? "bg-red-100 text-brand-red" : "bg-emerald-100 text-emerald-700"}`}>{late ? "OVERDUE" : r.status}</span></div>
            <p className="text-sm text-slate-600">{r.model_name} {r.unit_plate && <span className="rounded bg-yellow-300 px-1 text-xs font-extrabold">{r.unit_plate}</span>} · {r.booking_number}</p>
            <p className="text-xs text-slate-500">Return by {dt(r.return_at)} · Balance {formatLKR(computeInvoice(r).balance)}</p></button>); })}
          {!list.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400">No {mode === "return" ? "active" : "open"} rentals</p>}</div>
      </section>
      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        {!sel ? <div className="rounded-2xl border-2 border-dashed bg-white p-6 text-center text-sm text-slate-400">Select a rental on the left</div> : <>
          <a href={`/pos/docs?booking=${sel.id}&auto=1`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-bold text-slate-700">🖨 Print customer ID documents</a>
          <div className="rounded-2xl bg-white p-4">
            <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">2. {mode === "return" ? "Return details" : "Extend or take payment"}</h2>
            {mode === "return" ? <div className="grid grid-cols-2 gap-2">
              {sel.odometer_out == null && <label className="col-span-2 text-xs font-bold text-amber-700">⚠ Handover odometer was not recorded — enter it (km)<input inputMode="numeric" className={inp} value={f.odometer_out} onChange={(e) => setF({ ...f, odometer_out: e.target.value.replace(/\D/g, "") })} /></label>}
              <label className="col-span-2 text-xs font-bold text-slate-500">Odometer now (km){sel.odometer_out != null && <span className="font-normal"> — out: {sel.odometer_out}</span>}<input inputMode="numeric" className={inp} value={f.odometer_in} onChange={(e) => setF({ ...f, odometer_in: e.target.value.replace(/\D/g, "") })} /></label>
              <label className="col-span-2 text-xs font-bold text-slate-500">Extra km to charge (optional — overrides odometer calculation)<input inputMode="numeric" className={inp} value={f.extra_km} onChange={(e) => setF({ ...f, extra_km: e.target.value.replace(/\D/g, "") })} /></label>
              {([["fuel", "Fuel charge"], ["damage", "Damage"], ["late", "Late fee"], ["discount", "Discount"]] as const).map(([k, l]) =>
                <label key={k} className="text-xs font-bold text-slate-500">{l} (Rs)<input inputMode="numeric" className={inp} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") })} /></label>)}
            </div> : <div className="flex items-center justify-between"><span className="text-sm font-bold">Add days</span>
              <div className="flex items-center gap-2"><button onClick={() => setF({ ...f, days: String(Math.max(1, n(f.days) - 1)) })} className="h-11 w-11 rounded-xl bg-slate-100 text-xl font-bold">−</button>
                <span className="w-6 text-center text-lg font-extrabold">{f.days}</span><button onClick={() => setF({ ...f, days: String(n(f.days) + 1) })} className="h-11 w-11 rounded-xl bg-slate-100 text-xl font-bold">+</button></div></div>}
            <label className="mt-3 block text-xs font-bold text-slate-500">Payment received now (Rs)<input inputMode="numeric" className={inp} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })} /></label>
            <div className="mt-2 grid grid-cols-3 gap-1">{["cash", "bank transfer", "card"].map((m) => <button key={m} onClick={() => setF({ ...f, method: m })} className={`rounded-lg border py-2 text-xs font-bold capitalize ${f.method === m ? "border-brand-red bg-red-50 text-brand-red" : ""}`}>{m}</button>)}</div>
          </div>
          {preview && <div className="rounded-2xl bg-brand-charcoal p-4 text-sm text-white">
            {preview.lines.map((l) => <div key={l.label} className="flex justify-between"><span>{l.label}</span><span>{formatLKR(l.amount)}</span></div>)}
            {mode === "return" && preview.usedKm != null && <div className="flex justify-between text-slate-300"><span>Used / allowed</span><span>{preview.usedKm} / {preview.allowanceKm} km</span></div>}
            {mode === "extend" && <div className="flex justify-between text-slate-300"><span>New return</span><span>{dt(new Date(new Date(sel.return_at).getTime() + n(f.days) * 864e5).toISOString())}</span></div>}
            <div className="mt-2 flex justify-between border-t border-white/20 pt-2"><span>Total</span><b>{formatLKR(preview.total)}</b></div>
            <div className="flex justify-between text-lg font-extrabold"><span>Balance</span><span>{formatLKR(preview.balance)}</span></div></div>}
          {msg && <p className="text-sm font-bold text-brand-red">{msg}</p>}
          {mode === "return" && <OtpGate key={sel.id} phone={sel.customer_phone || ""} purpose="final_bill" trigger={otpTrig} onChange={(id) => { setOtpId(id); if (id && pending.current) { pending.current = false; submit("return", id); } }} />}
          {mode === "return" ? <button disabled={busy} onClick={() => submit("return")} className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white disabled:opacity-40">{busy ? "Saving…" : "Complete return"}</button>
            : <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => submit("extend")} className="rounded-2xl bg-brand-red py-4 font-extrabold text-white disabled:opacity-40">Extend {f.days} day(s)</button>
              <button disabled={busy || !n(f.amount)} onClick={() => submit("pay")} className="rounded-2xl bg-emerald-600 py-4 font-extrabold text-white disabled:opacity-40">Take payment</button></div>}
        </>}
      </aside>
    </div>
  );
}
