"use client";
import { usePlanInfo } from "@/lib/usePlanInfo";
import { LateWaiveButton } from "./LateWaiveButton";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { computeInvoice, whatsappSummary, type BookingRow } from "@/lib/billing/invoice";
import { formatLKR } from "@/lib/utils";

type Model = { id: string; name: string };
const STATUSES = ["pending", "approved", "active", "returned", "completed", "cancelled"];
const toLocal = (iso: string) => (iso ? new Date(new Date(iso).getTime() + 5.5 * 3.6e6).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v + ":00+05:30").toISOString() : "");

export function BookingsManager({ status }: { status?: string } = {}) {
  const { helmetRate, kms } = usePlanInfo();
  const [rows, setRows] = useState<BookingRow[]>([]); const [ready, setReady] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [edit, setEdit] = useState<Partial<BookingRow> | null>(null);
  const [q, setQ] = useState(""); const [msg, setMsg] = useState(""); const [admin, setAdmin] = useState(false);
  const [pay, setPay] = useState(""); const [fixPaid, setFixPaid] = useState<string | null>(null); const [payRef, setPayRef] = useState(""); const [saving, setSaving] = useState(false); const [err, setErr] = useState("");
  const open = (b: Partial<BookingRow>) => { setPay(""); setFixPaid(null); setErr(""); setPayRef(Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, "0")).join("")); setEdit(b); };
  useEffect(() => { fetch("/api/admin/me").then((r) => r.json()).then((a) => setAdmin(a?.role === "admin")).catch(() => null); }, []);
  const started = (b: Partial<BookingRow>) => ["active", "returned", "completed"].includes(String(b.status));
  async function del(b: BookingRow) { if (!confirm(`Delete ${b.booking_number} — ${b.customer_name}? The record and its payments${b.paid_lkr ? ` (${formatLKR(b.paid_lkr)})` : ""} are removed. This cannot be undone.`)) return;
    const r = await fetch(`/api/admin/bookings?id=${b.id}`, { method: "DELETE" }); const d = await r.json(); setMsg(r.ok ? `${b.booking_number} deleted ✓` : d.error); load(); }
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/bookings"); const d = await r.json();
    if (!r.ok) return setMsg(d.error); setReady(true); setRows(d.bookings); setModels(d.models);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!edit || saving) return;
    if (fixPaid === "") return setErr("Enter the correct total paid (0 if nothing was paid)");
    if (+pay && preview && +pay > preview.balance + +pay && !confirm(`This is more than the balance due (${formatLKR(Math.max(0, preview.balance + +pay))}). Save ${formatLKR(+pay)} anyway?`)) return;
    const { paid_lkr: _paid, ...rest } = edit; // the total paid only changes through a payment or a correction
    const body = { ...rest, ...(fixPaid != null ? { paid_lkr: fixPaid, paid_before: edit.paid_lkr || 0 } : { payment_received: pay }), payment_ref: payRef };
    setSaving(true); setErr("");
    try {
      const r = await fetch("/api/admin/bookings", { method: edit.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json(); if (!r.ok) return setErr(d.error || "Could not save");
      setMsg(+pay ? `Payment ${formatLKR(+pay)} saved ✓` : "Saved ✓"); setEdit(null); load();
    } catch { setErr("Could not save — check the internet connection and try again"); } finally { setSaving(false); }
  }
  const extend = (days: number) => edit && setEdit({ ...edit, extra_days: (Number(edit.extra_days) || 0) + days,
    return_at: new Date(new Date(edit.return_at || Date.now()).getTime() + days * 864e5).toISOString() });

  // "Returned" is the full return history: bikes that came back with a balance (returned) and settled ones (completed), newest first.
  const back = (b: BookingRow) => new Date(b.actual_return_at || b.return_at).getTime();
  const byTab = status === "returned" ? rows.filter((b) => b.status === "returned" || b.status === "completed").sort((x, y) => back(y) - back(x)) : rows.filter((b) => !status || b.status === status);
  const list = byTab.filter((b) => !q || [b.booking_number, b.customer_name, b.customer_phone, b.customer_nic, b.model_name, b.unit_plate].join(" ").toLowerCase().includes(q.toLowerCase()));
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";
  const F = (k: keyof BookingRow, label: string, type = "text") => (
    <label className="text-xs font-bold text-slate-600">{label}
      <input type={type} className={inp} value={(edit?.[k] as string | number | null) ?? ""} onChange={(e) => setEdit({ ...edit!, [k]: e.target.value })} /></label>);
  const preview = edit?.model_id && edit.pickup_at && edit.return_at ? (() => {
    const base = rows.find((r) => r.model_id === edit.model_id); if (!base) return null;
    return computeInvoice({ ...base, ...edit, extra_days: +(edit.extra_days || 0), odometer_in: edit.odometer_in ? +edit.odometer_in : null, odometer_out: edit.odometer_out ? +edit.odometer_out : null, extra_km_manual: edit.extra_km_manual ? +edit.extra_km_manual : null,
      late_fee_lkr: +(edit.late_fee_lkr || 0), fuel_charge_lkr: +(edit.fuel_charge_lkr || 0), damage_charge_lkr: +(edit.damage_charge_lkr || 0), discount_lkr: +(edit.discount_lkr || 0), paid_lkr: fixPaid != null ? +fixPaid : +(edit.paid_lkr || 0) + +pay } as BookingRow);
  })() : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input placeholder="🔍 Search name, phone, NIC, plate…" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " w-full bg-white py-2.5 sm:max-w-sm"} />
        <button onClick={() => open({ rental_plan: "daily", plan_km: kms.daily, status: "approved", extra_days: 0, pickup_at: new Date().toISOString(), return_at: new Date(Date.now() + 864e5).toISOString() })}
          className="w-full rounded-xl bg-brand-red px-4 py-3 text-sm font-bold text-white shadow sm:w-auto sm:py-2">+ New booking</button>
        {msg && <span className="self-center text-sm font-semibold text-brand-deep">{msg}</span>}
      </div>
      {/* Phone: rental cards */}
      <div className="space-y-2 md:hidden">
        {list.map((b) => { const i = computeInvoice(b); const late = b.status === "active" && new Date(b.return_at) < new Date(); const ST: Record<string, string> = { pending: "bg-amber-100 text-amber-700", approved: "bg-blue-100 text-blue-700", active: "bg-emerald-100 text-emerald-700", returned: "bg-violet-100 text-violet-700", completed: "bg-slate-100 text-slate-600", cancelled: "bg-slate-100 text-slate-400" }; return (
          <div key={b.id} className={`rounded-2xl bg-white p-3 shadow-sm ${late ? "ring-2 ring-brand-red" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><span className="inline-block rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-xs font-extrabold">{b.unit_plate || "No plate"}</span>
                <p className="mt-1 truncate text-base font-extrabold text-slate-900">{b.customer_name}</p>
                <p className="truncate text-xs text-slate-500">{b.model_name} · {b.rental_plan}{b.extra_days ? ` +${b.extra_days}d` : ""} · {b.booking_number}</p>
                {(b.customer_type === "foreign" || (b.pickup_location && !/office/i.test(b.pickup_location)) || (b.dropoff_location && !/office/i.test(b.dropoff_location))) && <p className="mt-1 text-xs font-semibold text-blue-700">{b.customer_type === "foreign" ? "🌍 Foreign · " : ""}📍 {b.pickup_location || "Office"} → {b.dropoff_location || "Office"}</p>}</div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase ${late ? "bg-red-100 text-brand-red" : ST[b.status] || "bg-slate-100"}`}>{late ? "Overdue" : b.status}</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2 text-xs">
              <div><p className="font-bold uppercase text-slate-400">Start</p><p className="font-semibold">{toLocal(b.started_at || b.pickup_at).replace("T", " ")}</p></div>
              <div><p className="font-bold uppercase text-slate-400">{b.actual_return_at ? "Returned" : "Due back"}</p><p className="font-semibold">{toLocal(b.actual_return_at || b.return_at).replace("T", " ")}</p></div>
              <div><p className="font-bold uppercase text-slate-400">Final bill</p><p className="text-sm font-extrabold">{formatLKR(i.total)}</p></div>
              <div><p className="font-bold uppercase text-slate-400">Balance</p><p className={`text-sm font-extrabold ${i.balance > 0 ? "text-brand-red" : "text-emerald-600"}`}>{i.balance > 0 ? formatLKR(i.balance) : "Settled"}</p></div>
              <p className="col-span-2 text-slate-500">Deposit <b className="text-slate-800">{formatLKR(b.deposit_lkr || 0)}</b></p>
            </div>
            <div className={`mt-2 grid gap-1.5 text-xs font-bold ${admin ? "grid-cols-4" : "grid-cols-3"}`}>
              <Link href={`/admin/invoice/${b.id}`} className="rounded-lg bg-slate-900 py-2 text-center text-white">Invoice</Link>
              <a target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-600 py-2 text-center text-white" href={`https://wa.me/${(b.customer_phone || "").replace(/\D/g, "").replace(/^0/, "94")}?text=${encodeURIComponent(whatsappSummary(b))}`}>WhatsApp</a>
              {(admin || !started(b)) ? <button onClick={() => open(b)} className="rounded-lg bg-red-50 py-2 text-brand-red">Edit</button> : <a href={`tel:${b.customer_phone}`} className="rounded-lg bg-slate-100 py-2 text-center">Call</a>}
              {admin && <button onClick={() => del(b)} className="rounded-lg border border-red-200 py-2 text-brand-red">Delete</button>}
            </div>
          </div>); })}
        {!list.length && <p className="rounded-2xl bg-white p-8 text-center text-sm text-slate-400">{ready ? "No bookings here" : "Loading…"}</p>}
      </div>
      <div className="hidden overflow-x-auto rounded-2xl border bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr>{["Booking", "Plate", "Customer", "Start", "Expected close", "Actual return", "Rental", "Deposit", "Extras", "Final bill", "Balance", "Status", "Actions"].map((h) => <th key={h} className={`px-3 py-2 ${h === "Actions" ? "sticky right-0 bg-slate-100 text-center" : ""}`}>{h}</th>)}</tr></thead>
          <tbody>{list.map((b) => { const i = computeInvoice(b); return (
            <tr key={b.id} className="border-t">
              <td className="px-3 py-2 font-bold">{b.booking_number}<div className="text-xs font-normal text-slate-500">{b.model_name} · {b.rental_plan}{b.extra_days ? ` +${b.extra_days}d` : ""}</div></td>
              <td className="px-3 py-2"><span className="rounded bg-yellow-300 px-1.5 py-0.5 text-xs font-extrabold">{b.unit_plate || "—"}</span></td>
              <td className="px-3 py-2">{b.customer_name}<div className="text-xs text-slate-500">{b.customer_phone}</div>{(b.pickup_location && !/office/i.test(b.pickup_location)) || (b.dropoff_location && !/office/i.test(b.dropoff_location)) ? <div className="text-xs font-semibold text-blue-700">📍 {b.pickup_location || "Office"} → {b.dropoff_location || "Office"}</div> : null}{b.rating ? <div className="text-xs text-amber-600">{"★".repeat(b.rating)}</div> : null}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">{toLocal(b.started_at || b.pickup_at).replace("T", " ")}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">{toLocal(b.return_at).replace("T", " ")}</td>
              <td className="whitespace-nowrap px-3 py-2 text-xs">{b.actual_return_at ? toLocal(b.actual_return_at).replace("T", " ") : "—"}</td>
              <td className="px-3 py-2">{formatLKR(i.lines[0]?.amount ?? 0)}</td>
              <td className="px-3 py-2">{formatLKR(b.deposit_lkr)}</td>
              <td className="px-3 py-2">{formatLKR(i.subtotal - (i.lines[0]?.amount ?? 0))}</td>
              <td className="px-3 py-2 font-bold">{formatLKR(i.total)}</td>
              <td className={`px-3 py-2 font-bold ${i.balance > 0 ? "text-brand-red" : "text-emerald-600"}`}>{formatLKR(i.balance)}</td>
              <td className="px-3 py-2"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold">{b.status}</span></td>
              <td className="sticky right-0 whitespace-nowrap border-l bg-white px-2 py-2"><div className="grid w-[150px] grid-cols-2 gap-1 text-center">
                {(admin || !started(b)) && <button onClick={() => open(b)} className="rounded-lg bg-red-50 px-2 py-1.5 text-xs font-bold text-brand-red">Edit</button>}
                {admin && <button onClick={() => del(b)} className="rounded-lg border border-red-200 px-2 py-1.5 text-xs font-bold text-brand-red">Delete</button>}
                <Link href={`/admin/invoice/${b.id}`} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-bold text-slate-700">Invoice</Link>
                <a target="_blank" rel="noopener noreferrer" className="rounded-lg bg-emerald-50 px-2 py-1.5 text-xs font-bold text-emerald-700"
                  href={`https://wa.me/${(b.customer_phone || "").replace(/\D/g, "").replace(/^0/, "94")}?text=${encodeURIComponent(whatsappSummary(b))}`}>WhatsApp</a>
              </div></td>
            </tr>); })}
            {!list.length && <tr><td colSpan={13} className="px-3 py-8 text-center text-slate-400">{ready ? "No bookings here" : "Loading…"}</td></tr>}
          </tbody>
        </table>
      </div>

      {edit && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-2" onClick={() => setEdit(null)}>
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-extrabold">{edit.id ? `Edit ${edit.booking_number}` : "New booking"}</h2>
            {edit.id && started(edit) && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-xs font-bold text-amber-800">This rental has started — Admin edit. Every change is saved to the audit log with before/after values.</p>}
            <div className="mb-4 rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-3">
              <h3 className="text-sm font-extrabold text-emerald-900">💵 {edit.id ? "Payment received" : "Advance received"}</h3>
              <div className="my-2 grid grid-cols-3 gap-2 text-xs text-slate-600"><div>Total bill<br /><b className="text-sm text-slate-900">{preview ? formatLKR(preview.total) : "—"}</b></div>
                <div>{fixPaid != null ? "Correct total paid" : "Already paid"}<br />{fixPaid != null ? <input inputMode="numeric" aria-label="Correct total paid" className={inp + " bg-white"} value={fixPaid} onChange={(e) => setFixPaid(e.target.value.replace(/\D/g, ""))} /> : <b className="text-sm text-emerald-700">{formatLKR(edit.paid_lkr || 0)}</b>}</div>
                <div>Balance after this<br /><b className={`text-sm ${preview && preview.balance > 0 ? "text-brand-red" : "text-emerald-700"}`}>{preview ? formatLKR(preview.balance) : "—"}</b></div></div>
              <div className="grid grid-cols-2 gap-2">
                {fixPaid == null && <label className="text-xs font-bold text-slate-600">Amount received now (Rs)<input inputMode="numeric" placeholder="0" className={inp + " bg-white py-2.5 text-base font-bold"} value={pay} onChange={(e) => setPay(e.target.value.replace(/\D/g, ""))} /></label>}
                <label className="text-xs font-bold text-slate-600">Payment method<select className={inp + " bg-white py-2.5 text-base"} value={edit.payment_method || "cash"} onChange={(e) => setEdit({ ...edit, payment_method: e.target.value })}>
                  {[...new Set(["cash", "bank transfer", "card", edit.payment_method || "cash"])].map((p) => <option key={p}>{p}</option>)}</select></label></div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                {fixPaid == null && preview && preview.balance > 0 ? <button type="button" onClick={() => setPay(String(preview.balance + +pay))} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Full balance: {formatLKR(preview.balance + +pay)}</button> : <span />}
                {edit.id && <button type="button" onClick={() => { setPay(""); setFixPaid(fixPaid == null ? String(edit.paid_lkr || 0) : null); }} className="text-xs font-bold text-slate-500 underline">{fixPaid == null ? "Wrong amount entered before? Correct total paid" : "Cancel correction"}</button>}</div>
            </div>
            <div className="mb-4 rounded-2xl border-2 border-blue-200 bg-blue-50 p-3">{F("deposit_lkr", "🔒 Refundable deposit (Rs) — not part of the bill", "number")}</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {F("customer_name", "Customer name")}{F("customer_phone", "Phone")}{F("customer_nic", "NIC")}
              <label className="text-xs font-bold text-slate-600">Bike<select className={inp} value={edit.model_id || ""} onChange={(e) => setEdit({ ...edit, model_id: e.target.value })}>
                <option value="">Select…</option>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600">Plan<select className={inp} value={edit.rental_plan} onChange={(e) => setEdit({ ...edit, rental_plan: e.target.value, plan_km: kms[e.target.value as "daily"] })}>
                {["daily", "weekly", "monthly"].map((p) => <option key={p}>{p}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600">Status<select className={inp} value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="text-xs font-bold text-slate-600">Pickup<input type="datetime-local" className={inp} value={toLocal(edit.pickup_at || "")} onChange={(e) => setEdit({ ...edit, pickup_at: fromLocal(e.target.value) })} /></label>
              <label className="text-xs font-bold text-slate-600">Return<input type="datetime-local" className={inp} value={toLocal(edit.return_at || "")} onChange={(e) => setEdit({ ...edit, return_at: fromLocal(e.target.value) })} /></label>
              <div className="flex items-end gap-1 text-xs font-bold">Extra days: {edit.extra_days || 0}
                <button type="button" onClick={() => extend(1)} className="ml-1 rounded bg-emerald-600 px-2 py-1 text-white">+1 day</button>
                <button type="button" onClick={() => (edit.extra_days || 0) > 0 && extend(-1)} className="rounded bg-slate-200 px-2 py-1">−1</button></div>
              {F("unit_plate", "Number plate")}{F("odometer_out", "Odometer out (km)", "number")}{F("odometer_in", "Odometer in (km)", "number")}{F("extra_km_manual", "Extra km (manual, overrides)", "number")}{F("late_fee_lkr", "Late fee (Rs)", "number")}
              {F("fuel_charge_lkr", "Fuel charge (Rs)", "number")}{F("damage_charge_lkr", "Damage (Rs)", "number")}{F("discount_lkr", "Discount (Rs)", "number")}
              {F("rental_override_lkr", "Rental amount override (Rs)", "number")}{F("discount_pct", "Discount %", "number")}{F("late_rate_lkr", "Late fee per 24h (Rs)", "number")}
              {F("location_charge_lkr", "Pickup/drop-off charge (Rs)", "number")}<label className="text-xs font-bold text-slate-600">Helmets out (1 free)<input type="number" className={inp} value={edit.helmets_out ?? ""} onChange={(e) => setEdit({ ...edit, helmets_out: e.target.value as unknown as number,
                ...(+e.target.value > 1 && !(Number(edit.helmets_out) > 1) && !Number(edit.extra_helmet_rate_lkr) ? { extra_helmet_rate_lkr: helmetRate } : {}) })} /></label>
              {F("extra_helmet_rate_lkr", "Extra helmet Rs / day each", "number")}{F("helmets_in", "Helmets in", "number")}{F("helmet_rate_lkr", "Missing helmet Rs each", "number")}
              <label className="text-xs font-bold text-slate-600">Wash & wax / Oil spray<select className={inp} value={edit.service_kind ? "wash_oil" : ""} onChange={(e) => setEdit({ ...edit, service_kind: e.target.value || null })}><option value="">None</option><option value="wash_oil">Wash & wax / Oil spray</option></select></label>
              {F("service_charge_lkr", "Service charge (Rs)", "number")}
              <label className="text-xs font-bold text-slate-600">Actual return<input type="datetime-local" className={inp} value={toLocal(edit.actual_return_at || "")} onChange={(e) => setEdit({ ...edit, actual_return_at: fromLocal(e.target.value) })} /></label>
            </div>
            <label className="mt-3 block text-xs font-bold text-slate-600">Notes<textarea className={inp} value={edit.notes || ""} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></label>
            {admin && edit.id && <div className="mt-3"><LateWaiveButton id={edit.id} waived={!!edit.late_waived} onDone={(v) => { setEdit((e) => (e ? { ...e, late_waived: v } : e)); load(); }} /></div>}
            {preview && <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-sm sm:grid-cols-4">
              <div>Allowance<br /><b>{preview.allowance}</b></div><div>Used<br /><b>{preview.usedKm ?? "—"} km</b></div>
              <div>Total<br /><b>{formatLKR(preview.total)}</b></div><div>Balance<br /><b className="text-brand-red">{formatLKR(preview.balance)}</b></div></div>}
            {err && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-bold text-brand-red">{err}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setEdit(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button>
              <button onClick={save} disabled={saving} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving…" : +pay ? `Save payment ${formatLKR(+pay)}` : "Save"}</button>
            </div>
          </div>
        </div>)}
    </div>
  );
}
