"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Search } from "lucide-react";
import { ChangePhone } from "@/components/admin/ChangePhone";
import { BookingForm, type EditBooking } from "./BookingForm";
import { ConfirmShare } from "./ConfirmShare";
import { DepositEdit } from "./DepositEdit";
import { LateWaiveButton } from "@/components/admin/LateWaiveButton";
import { Handover } from "./Handover";
import { computeInvoice, type BookingRow } from "@/lib/billing/invoice";
import { formatLKR } from "@/lib/utils";

const nowLocal = () => new Date(Date.now() + 5.5 * 3.6e6).toISOString().slice(0, 16);
const isoL = (v: string) => new Date(v + ":00+05:30").toISOString();
const latePeriods = (due: string, actual: string) => { const over = new Date(actual).getTime() - new Date(due).getTime() - 3.6e6; return over < 0 ? 0 : 1 + Math.floor(over / 864e5); };
const EMPTY = { odometer_out: "", extra_km: "", odometer_in: "", fuel: "", damage: "", late: "", discount: "", amount: "", days: "1", method: "cash", actual_return_at: "", service_kind: "wash_oil", service_charge: "1000", helmets_in: "", helmet_rate: "4300", rating: "", rating_note: "", helmets_out: "", unit_plate: "" };
const dt = (s: string) => new Date(s).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" });
export function PosManage({ mode, openId }: { mode: "return" | "extend"; openId?: string }) {
  const [rows, setRows] = useState<BookingRow[]>([]); const [q, setQ] = useState(""); const [sel, setSel] = useState<BookingRow | null>(null);
  const [f, setF] = useState({ ...EMPTY });
  const [msg, setMsg] = useState(""); const [creating, setCreating] = useState(false); const [editing, setEditing] = useState(false); const [confirmText, setConfirm] = useState("");
  const [filter, setFilter] = useState<"bookings" | "active" | "all">("all"); const [done, setDone] = useState<{ id: string; total: number; balance: number; status: string; paid: number; received: number; lines: { label: string; amount: number }[]; usedKm: number | null; allowanceKm: number; customer_id: string | null } | null>(null); const [busy, setBusy] = useState(false);
  const load = () => fetch("/api/pos?active=1").then((r) => r.json()).then((d) => setRows(d.rentals || []));
  useEffect(() => { fetch("/api/pos?active=1").then((r) => r.json()).then((d) => { const rs: BookingRow[] = d.rentals || []; setRows(rs); const r = openId && rs.find((x) => x.id === openId); if (r) { setSel(r); setQ(r.booking_number); } }); }, [openId]);
  const list = rows.filter((r) => (mode === "return" ? r.status === "active" : filter === "bookings" ? ["approved", "pending"].includes(String(r.status)) : filter === "active" ? r.status !== "approved" && r.status !== "pending" : true)).filter((r) => !q || [r.customer_name, r.customer_phone, r.customer_nic, r.unit_plate, r.booking_number].join(" ").toLowerCase().includes(q.toLowerCase()));
  const n = (v: string) => Number(v) || 0;
  const actual = f.actual_return_at ? isoL(f.actual_return_at) : new Date().toISOString();
  const autoLate = sel && !sel.late_waived ? latePeriods(sel.return_at, actual) * (sel.late_rate_lkr ?? 3000) : 0;
  const preview = sel ? computeInvoice({ ...sel, ...(mode === "return" ? { odometer_out: sel.odometer_out ?? (f.odometer_out ? n(f.odometer_out) : null), extra_km_manual: f.extra_km ? n(f.extra_km) : sel.extra_km_manual, odometer_in: f.odometer_in ? n(f.odometer_in) : sel.odometer_in, fuel_charge_lkr: n(f.fuel), damage_charge_lkr: n(f.damage), late_fee_lkr: f.late === "" ? autoLate : n(f.late), discount_lkr: n(f.discount),
      service_kind: f.service_kind || null, service_charge_lkr: n(f.service_charge), helmets_in: f.helmets_in === "" ? (sel.helmets_out ?? 1) : n(f.helmets_in), helmet_rate_lkr: n(f.helmet_rate) }
    : { extra_days: (sel.extra_days || 0) + n(f.days), return_at: new Date(new Date(sel.return_at).getTime() + n(f.days) * 864e5).toISOString() }), paid_lkr: (sel.paid_lkr || 0) + n(f.amount) }) : null;
  const [role, setRole] = useState("");
  useEffect(() => { fetch("/api/admin/me").then((r) => (r.ok ? r.json() : null)).then((d) => setRole(d?.role || "")).catch(() => null); }, []);
  async function removeBooking() {
    if (!confirm(`Delete booking ${sel!.booking_number} — ${sel!.customer_name}?${sel!.paid_lkr ? ` Its payment records (${formatLKR(sel!.paid_lkr)}) are deleted too.` : ""} This cannot be undone.`)) return;
    setBusy(true); const r = await fetch(`/api/admin/bookings?id=${sel!.id}`, { method: "DELETE" }); const d = await r.json(); setBusy(false);
    if (!r.ok) return setMsg(d.error);
    setSel(null); setQ(""); setNote(`${sel!.booking_number} deleted ✓ — the bike is free again`); load();
  }
  const [note, setNote] = useState("");
  async function blacklist() {
    const reason = prompt(`Blacklist ${sel!.customer_name}? Enter the reason (fraud, illegal activity, serious misconduct…)`); if (!reason) return;
    const r = await fetch("/api/admin/members", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: (sel as { customer_id?: string }).customer_id, phone: sel!.customer_phone, action: "ban", reason }) });
    const d = await r.json(); setMsg(r.ok ? "Customer blacklisted — they cannot make new bookings" : d.error);
  }
  async function submit(action: "return" | "extend" | "pay" | "start") {
    if (action === "return" && !n(f.rating)) return setMsg("Select a 1–5 star customer rating first");
    setBusy(true); setMsg("");
    const body = { id: sel!.id, action, ...f, late: action === "return" && f.late === "" ? String(autoLate) : f.late, actual_return_at: f.actual_return_at ? isoL(f.actual_return_at) : "" };
    const r = await fetch("/api/pos", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) return setMsg(d.error);
    setDone(d); load();
  }
  const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-base";
  const reset = () => { setDone(null); setSel(null); setF({ ...EMPTY }); setMsg(""); };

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
        {mode === "extend" && <div className="mb-3 space-y-2">
          <button onClick={() => setCreating(true)} className="w-full rounded-2xl bg-brand-red py-3.5 text-base font-extrabold text-white shadow">+ New booking (future date)</button>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1 text-sm font-bold">{([["all", "All"], ["bookings", `Bookings (${rows.filter((r) => ["approved", "pending"].includes(String(r.status))).length})`], ["active", "Active"]] as const).map(([k, l]) =>
            <button key={k} onClick={() => setFilter(k)} className={`rounded-lg py-2 ${filter === k ? "bg-slate-900 text-white" : "text-slate-500"}`}>{l}</button>)}</div>
        </div>}
        <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">1. Find the {mode === "extend" ? "booking or rental" : "rental"}</h2>
        <div className="mb-3 flex items-center gap-2 rounded-xl border bg-white px-3"><Search className="h-5 w-5 text-slate-400" />
          <input className="w-full py-3 text-base outline-none" placeholder="Name, phone, NIC, plate or booking no." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {note && <p role="status" className="mb-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">{note}</p>}
        <div className="space-y-2">{list.map((r) => { const late = new Date(r.return_at) < new Date() && r.status === "active"; return (
          <button key={r.id} onClick={() => { setSel(r); setConfirm(""); setMsg(""); }} className={`w-full rounded-2xl border-2 bg-white p-3 text-left ${sel?.id === r.id ? "border-brand-red" : "border-transparent"}`}>
            <div className="flex items-center justify-between"><b>{r.customer_name}</b><span className={`rounded-full px-2 text-xs font-bold ${late ? "bg-red-100 text-brand-red" : r.status === "approved" ? "bg-blue-100 text-blue-700" : "bg-emerald-100 text-emerald-700"}`}>{late ? "OVERDUE" : r.status === "approved" ? "BOOKED" : r.status === "pending" ? "REQUEST" : r.status}</span></div>
            <p className="text-sm text-slate-600">{r.model_name} {r.unit_plate && <span className="rounded bg-yellow-300 px-1 text-xs font-extrabold">{r.unit_plate}</span>} · {r.booking_number}</p>
            <p className="text-xs text-slate-500">{["approved", "pending"].includes(String(r.status)) ? `Pickup ${dt(r.pickup_at)} · ` : ""}Return by {dt(r.return_at)} · Balance {formatLKR(computeInvoice(r).balance)}</p></button>); })}
          {!list.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400">No {mode === "return" ? "active" : "open"} rentals</p>}</div>
      </section>
      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        {!sel ? <div className="rounded-2xl border-2 border-dashed bg-white p-6 text-center text-sm text-slate-400">Select a {mode === "extend" ? "booking or rental" : "rental"} on the left</div> : sel.status === "approved" || sel.status === "pending" ? <>
          <div className="rounded-2xl bg-white p-3 text-sm">
            <div className="flex items-start justify-between gap-2"><div><p className="font-extrabold">{sel.customer_name}</p><p className="text-xs text-slate-500">📱 {sel.customer_phone} · {sel.booking_number}</p></div>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${sel.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>{sel.status === "pending" ? "WEBSITE REQUEST" : "BOOKED"}</span></div>
            {sel.status === "pending" && <button onClick={async () => { setMsg(""); const r = await fetch("/api/pos/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sel.id, action: "approve" }) }); const d = await r.json(); if (!r.ok) return setMsg(d.error); setConfirm(d.confirmation); setSel({ ...sel, status: "approved" }); load(); setMsg(d.sms === "sent" ? "Confirmed ✓ — bike reserved, SMS sent" : "Confirmed ✓ — bike reserved"); }}
              className="mt-2 w-full rounded-xl bg-blue-600 py-2.5 text-sm font-extrabold text-white">✅ Confirm & reserve bike</button>}
            <p className="mt-2 text-xs text-slate-600"><b>{sel.model_name}</b> · {dt(sel.pickup_at)} → {dt(sel.return_at)}</p>
            {((sel as { pickup_location?: string }).pickup_location || (sel as { dropoff_location?: string }).dropoff_location) && <p className="text-xs text-blue-700">📍 {(sel as { pickup_location?: string }).pickup_location || "Office"} → {(sel as { dropoff_location?: string }).dropoff_location || "Office"}</p>}
            <p className="text-xs text-slate-500">Paid so far {formatLKR(sel.paid_lkr || 0)}{(sel as { notes?: string }).notes ? ` · ${(sel as { notes?: string }).notes}` : ""}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-bold">
              <button onClick={() => setEditing(true)} className="rounded-xl border py-2.5">✏️ Edit booking</button>
              <button onClick={async () => { const r = await fetch("/api/pos/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: sel.id, action: "confirm" }) }); const d = await r.json(); r.ok ? setConfirm(d.confirmation) : setMsg(d.error); }} className="rounded-xl border py-2.5">📨 Confirmation</button>
            </div>
            {role === "admin" ? <button disabled={busy} onClick={removeBooking} className="mt-2 w-full rounded-xl border-2 border-red-200 py-2.5 text-sm font-bold text-brand-red">🗑 Delete booking</button> : role && <p className="mt-2 text-xs text-slate-500">Wrong or test booking? Only the Admin can delete it.</p>}
            {confirmText && <div className="mt-3"><ConfirmShare text={confirmText} phone={sel.customer_phone || ""} bookingId={sel.id} /></div>}
            <div className="mt-3 flex gap-2"><input inputMode="numeric" placeholder="Advance / payment Rs" className={inp + " mt-0"} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value.replace(/\D/g, "") })} />
              <button disabled={busy || !n(f.amount)} onClick={() => submit("pay")} className="shrink-0 rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white disabled:opacity-40">Take payment</button></div>
          </div>
          {msg && <p className="text-sm font-bold text-brand-red">{msg}</p>}
          <Handover key={sel.id} booking={sel} onStarted={(d) => { setDone({ ...d, usedKm: null, allowanceKm: 0, customer_id: null } as NonNullable<typeof done>); load(); }} />
        </> : <>
          <div className="rounded-2xl bg-white p-3 text-sm"><p className="font-extrabold">{sel.customer_name}</p><p className="text-xs text-slate-500">📱 {sel.customer_phone}</p>
            <ChangePhone customerId={(sel as { customer_id?: string }).customer_id} oldPhone={sel.customer_phone || ""} field="phone" label="customer phone" onDone={(p) => { setSel({ ...sel, customer_phone: p }); setRows((rs) => rs.map((r) => (r.id === sel.id ? { ...r, customer_phone: p } : r))); setMsg("Phone number updated ✓ — reminders will go to the new number"); }} /></div>
          <DepositEdit id={sel.id} value={sel.deposit_lkr || 0} admin={role === "admin"} onSaved={(v) => { setSel((s) => (s ? { ...s, deposit_lkr: v } : s)); setRows((rs) => rs.map((r) => (r.id === sel.id ? { ...r, deposit_lkr: v } : r))); }} />
          <a href={`/pos/docs?booking=${sel.id}&auto=1`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white py-3 text-sm font-bold text-slate-700">🖨 Print customer ID documents</a>
          <div className="rounded-2xl bg-white p-4">
            <h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">2. {mode === "return" ? "Return details" : "Extend or take payment"}</h2>
            {mode === "return" ? <div className="grid grid-cols-2 gap-2">
              {sel.odometer_out == null && <label className="col-span-2 text-xs font-bold text-amber-700">⚠ Handover odometer was not recorded — enter it (km)<input inputMode="numeric" className={inp} value={f.odometer_out} onChange={(e) => setF({ ...f, odometer_out: e.target.value.replace(/\D/g, "") })} /></label>}
              <label className="col-span-2 text-xs font-bold text-slate-500">Odometer now (km){sel.odometer_out != null && <span className="font-normal"> — out: {sel.odometer_out}</span>}<input inputMode="numeric" className={inp} value={f.odometer_in} onChange={(e) => setF({ ...f, odometer_in: e.target.value.replace(/\D/g, "") })} /></label>
              <label className="col-span-2 text-xs font-bold text-slate-500">Extra km to charge (optional — overrides odometer calculation)<input inputMode="numeric" className={inp} value={f.extra_km} onChange={(e) => setF({ ...f, extra_km: e.target.value.replace(/\D/g, "") })} /></label>
              <label className="col-span-2 text-xs font-bold text-slate-500">Actual return date & time (blank = now)<input type="datetime-local" className={inp} value={f.actual_return_at} onChange={(e) => setF({ ...f, actual_return_at: e.target.value })} /></label>
              <p className="col-span-2 -mt-1 text-[11px] text-slate-500">Agreed return {dt(sel.return_at)} · late fee Rs {(sel.late_rate_lkr ?? 3000).toLocaleString()} / 24h → auto {formatLKR(autoLate)}</p>
              {role === "admin" && <div className="col-span-2"><LateWaiveButton id={sel.id} waived={!!sel.late_waived} onDone={(v) => { setSel({ ...sel, late_waived: v }); setF((x) => ({ ...x, late: "" })); setRows((rs) => rs.map((r) => (r.id === sel.id ? { ...r, late_waived: v } : r))); }} /></div>}
              {([["fuel", "Fuel charge"], ["damage", "Damage"], ["late", "Late fee (auto if blank)"], ["discount", "Discount"]] as const).map(([k, l]) =>
                <label key={k} className="text-xs font-bold text-slate-500">{l} (Rs)<input inputMode="numeric" className={inp} placeholder={k === "late" ? String(autoLate) : ""} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "") })} /></label>)}
              <div className="col-span-2 rounded-lg border-2 p-3">
                <p className="text-xs font-bold text-slate-500">Wash &amp; wax / Oil spray</p>
                <label className={`mt-1 flex items-center gap-3 text-sm font-bold ${!f.service_kind ? "text-emerald-700" : ""}`}><input type="checkbox" className="h-5 w-5" checked={!f.service_kind} onChange={(e) => setF({ ...f, service_kind: e.target.checked ? "" : "wash_oil" })} />Customer already did Wash &amp; wax / Oil spray — no charge</label>
                {f.service_kind ? <p className="mt-1 text-xs font-bold text-brand-red">Not done by customer → Rs {Number(f.service_charge || 0).toLocaleString()} added to the bill</p> : null}
              </div>
              {f.service_kind && <label className="col-span-2 text-xs font-bold text-slate-500">Service charge (Rs)<input inputMode="numeric" className={inp} value={f.service_charge} onChange={(e) => setF({ ...f, service_charge: e.target.value.replace(/\D/g, "") })} /></label>}
              <label className="text-xs font-bold text-slate-500">Helmets returned (out: {sel.helmets_out ?? 1})<input inputMode="numeric" className={inp} placeholder={String(sel.helmets_out ?? 1)} value={f.helmets_in} onChange={(e) => setF({ ...f, helmets_in: e.target.value.replace(/\D/g, "") })} /></label>
              <label className="text-xs font-bold text-slate-500">Missing helmet charge (Rs each)<input inputMode="numeric" className={inp} value={f.helmet_rate} onChange={(e) => setF({ ...f, helmet_rate: e.target.value.replace(/\D/g, "") })} /></label>
              <div className="col-span-2 rounded-xl border-2 border-amber-200 bg-amber-50 p-2"><p className="flex items-center justify-between text-xs font-bold text-amber-800">Customer rating (required to close)<button type="button" onClick={() => blacklist()} className="rounded-md bg-slate-900 px-2 py-1 text-[11px] text-white">🚫 Blacklist customer</button></p>
                <div className="mt-1 flex gap-1">{[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" onClick={() => setF({ ...f, rating: String(k) })} className={`h-11 flex-1 rounded-lg text-xl ${n(f.rating) >= k ? "bg-amber-400 text-white" : "bg-white text-slate-300"}`}>★</button>)}</div>
                <input className={inp + " mt-1"} placeholder="Rating note (optional)" value={f.rating_note} onChange={(e) => setF({ ...f, rating_note: e.target.value })} /></div>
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
          {mode === "return" ? <button disabled={busy} onClick={() => submit("return")} className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white disabled:opacity-40">{busy ? "Saving…" : "Complete return"}</button>
            : <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => submit("extend")} className="rounded-2xl bg-brand-red py-4 font-extrabold text-white disabled:opacity-40">Extend {f.days} day(s)</button>
              <button disabled={busy || !n(f.amount)} onClick={() => submit("pay")} className="rounded-2xl bg-emerald-600 py-4 font-extrabold text-white disabled:opacity-40">Take payment</button></div>}
        </>}
      </aside>
      {creating && <BookingForm onClose={() => setCreating(false)} onSaved={load} />}
      {editing && sel && <BookingForm edit={sel as unknown as EditBooking} onClose={() => setEditing(false)} onSaved={() => { load(); setSel(null); setMsg("Booking updated ✓"); }} />}
    </div>
  );
}
