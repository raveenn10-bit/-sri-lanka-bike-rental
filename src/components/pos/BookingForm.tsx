"use client";
import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { formatLKR } from "@/lib/utils";
import { ConfirmShare } from "./ConfirmShare";
import { NO_PRICE, PriceEdit, agreedTotal, onUnitsChange, type Price } from "./PriceEdit";

type Model = { id: string; name: string; category: string; available_quantity: number; booked: number; free: number; daily_rate_lkr: number; weekly_rate_lkr: number; monthly_rate_lkr: number };
type Loc = { id: string; name: string; pickup_charge_lkr: number; dropoff_charge_lkr: number };
export type EditBooking = { id: string; booking_number: string; customer_name: string | null; customer_phone: string | null; model_id: string; rental_plan: string; pickup_at: string; return_at: string; notes?: string | null; rental_override_lkr?: number | null; rate_daily?: number | null; rate_weekly?: number | null; rate_monthly?: number | null };

// SL local "YYYY-MM-DDTHH:mm" for <input type=datetime-local>
const toLocal = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3.6e6).toISOString().slice(0, 16);
const plus = (h: number) => toLocal(new Date(Date.now() + h * 3.6e6).toISOString().slice(0, 13) + ":00:00Z");
const days = (a: string, b: string) => Math.max(1, Math.ceil((new Date(b).getTime() - new Date(a).getTime()) / 864e5));
const unitsOf = (plan: string, a: string, b: string) => Math.ceil(days(a, b) / (plan === "monthly" ? 30 : plan === "weekly" ? 7 : 1));

/** New future booking (minimal details) or edit of an existing booking before the rental starts. */
export function BookingForm({ edit, onClose, onSaved }: { edit?: EditBooking | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    customer_name: edit?.customer_name ?? "", phone: edit?.customer_phone ?? "", model_id: edit?.model_id ?? "", qty: "1", plan: edit?.rental_plan ?? "daily",
    pickup_at: edit ? toLocal(edit.pickup_at) : plus(24).replace(/T\d\d:/, "T09:"), return_at: edit ? toLocal(edit.return_at) : plus(48).replace(/T\d\d:/, "T09:"),
    advance: "", method: "cash", pickup_location: "office", dropoff_location: "office", notes: edit?.notes ?? "", customer_type: "local",
  });
  const [price, setPrice] = useState<Price>(() => { // price already agreed on this booking
    const o = Number(edit?.rental_override_lkr) || 0; if (!edit || !o) return NO_PRICE;
    const u = unitsOf(edit.rental_plan, edit.pickup_at, edit.return_at);
    return o % u ? { rate: "", total: String(o) } : { rate: String(o / u), total: "" };
  });
  const [models, setModels] = useState<Model[]>([]); const [locs, setLocs] = useState<Loc[]>([]);
  const [terms, setTerms] = useState(!!edit); const [sms, setSms] = useState(true); const [locTouched, setLocTouched] = useState(false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const [done, setDone] = useState<{ text: string; phone: string; numbers: string[]; sms: string } | null>(null);
  const [key] = useState(() => crypto.randomUUID());
  const set = (k: keyof typeof f, v: string) => {
    if ((k === "plan" || k === "model_id") && v !== f[k]) setPrice(NO_PRICE);
    if (k === "pickup_at" || k === "return_at") { const n = { ...f, [k]: v }; if (unitsOf(f.plan, n.pickup_at, n.return_at) !== unitsOf(f.plan, f.pickup_at, f.return_at)) setPrice(onUnitsChange); }
    setF((x) => ({ ...x, [k]: v }));
  };
  const validDates = f.pickup_at && f.return_at && new Date(f.return_at) > new Date(f.pickup_at);

  useEffect(() => { fetch("/api/locations").then((r) => r.json()).then((d) => setLocs(d.locations || [])).catch(() => null); }, []);
  useEffect(() => { // live availability for the chosen dates
    if (!validDates) { setModels([]); return; }
    const t = setTimeout(() => fetch(`/api/pos/bookings?from=${encodeURIComponent(f.pickup_at)}&to=${encodeURIComponent(f.return_at)}${edit ? `&exclude=${edit.id}` : ""}`)
      .then((r) => r.json()).then((d) => setModels(d.models || [])).catch(() => null), 250);
    return () => clearTimeout(t);
  }, [f.pickup_at, f.return_at, validDates, edit]);

  const model = models.find((m) => m.id === f.model_id);
  const qty = Math.max(1, Number(f.qty) || 1);
  const units = validDates ? unitsOf(f.plan, f.pickup_at, f.return_at) : 1;
  const kept = edit && f.model_id === edit.model_id ? (f.plan === "monthly" ? edit.rate_monthly : f.plan === "weekly" ? edit.rate_weekly : edit.rate_daily) : null; // price saved with this booking
  const base = !model ? 0 : kept != null ? kept : f.plan === "monthly" ? model.monthly_rate_lkr : f.plan === "weekly" ? model.weekly_rate_lkr : model.daily_rate_lkr;
  const agreed = agreedTotal(price, units);
  const estimate = useMemo(() => {
    if (!model || !validDates) return 0;
    const per = Number(agreed) || base * units;
    const loc = (locs.find((l) => l.id === f.pickup_location)?.pickup_charge_lkr || 0) + (locs.find((l) => l.id === f.dropoff_location)?.dropoff_charge_lkr || 0);
    return per * qty + loc;
  }, [model, validDates, agreed, base, units, qty, locs, f.pickup_location, f.dropoff_location]);
  const tooMany = !!model && qty > model.free;

  async function save() {
    setBusy(true); setMsg("");
    const body = edit
      ? { id: edit.id, customer_name: f.customer_name, phone: f.phone, model_id: f.model_id, plan: f.plan, pickup_at: f.pickup_at, return_at: f.return_at, notes: f.notes, rental_override: agreed, ...(locTouched ? { pickup_location: f.pickup_location, dropoff_location: f.dropoff_location } : {}) }
      : { ...f, rental_override: agreed, send_sms: sms ? "1" : "0", idempotency_key: key };
    const r = await fetch("/api/pos/bookings", { method: edit ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) return setMsg(d.error || "Could not save");
    onSaved();
    if (edit) return onClose();
    setDone({ text: d.confirmation, phone: f.phone, numbers: d.bookings.map((b: { booking_number: string }) => b.booking_number), sms: d.sms });
  }

  const inp = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm";
  const lbl = "text-xs font-bold text-slate-600";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-3" onClick={onClose}>
      <div className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">{done ? "Booking confirmed ✓" : edit ? `Edit booking ${edit.booking_number}` : "New future booking"}</h2>
          <button onClick={onClose} className="rounded-full bg-slate-100 p-2" aria-label="Close"><X className="h-5 w-5" /></button></div>

        {done ? <div className="space-y-3">
          <p className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Saved {done.numbers.join(", ")} · bike reserved for these dates. {done.sms === "sent" ? "SMS confirmation sent ✓" : done.sms === "failed" ? "SMS could not be sent — use WhatsApp or copy below." : ""}</p>
          <ConfirmShare text={done.text} phone={done.phone} />
          <button onClick={onClose} className="w-full rounded-xl bg-brand-red py-3 font-bold text-white">Done</button>
        </div> : <div className="space-y-3">
          {!edit && <p className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900">Only basic details are needed now. Documents, deposit and agreed amounts are added when the customer comes to collect the bike.</p>}
          <div className="grid grid-cols-2 gap-2">
            <label className={`${lbl} col-span-2 sm:col-span-1`}>Customer name *<input className={inp} value={f.customer_name} onChange={(e) => set("customer_name", e.target.value)} /></label>
            <label className={`${lbl} col-span-2 sm:col-span-1`}>Phone *<input className={inp} inputMode="tel" placeholder="077 123 4567" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></label>
            <label className={lbl}>Start date & time *<input type="datetime-local" className={inp} value={f.pickup_at} onChange={(e) => set("pickup_at", e.target.value)} /></label>
            <label className={lbl}>End date & time *<input type="datetime-local" className={inp} value={f.return_at} onChange={(e) => set("return_at", e.target.value)} /></label>
          </div>
          {f.pickup_at && f.return_at && !validDates && <p className="text-xs font-bold text-brand-red">End must be after start</p>}
          {validDates && <p className="text-xs text-slate-500">{days(f.pickup_at, f.return_at)} day(s)</p>}

          <div><p className={lbl}>Bike * <span className="font-normal text-slate-400">— free for these dates</span></p>
            <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">{models.map((m) => (
              <button key={m.id} type="button" disabled={m.free === 0 && m.id !== f.model_id} onClick={() => set("model_id", m.id)}
                className={`rounded-xl border-2 p-2 text-left text-xs disabled:opacity-40 ${f.model_id === m.id ? "border-brand-red bg-red-50" : "border-slate-200"}`}>
                <p className="font-extrabold text-slate-900">{m.name}</p>
                <p className={m.free ? "font-bold text-emerald-700" : "font-bold text-brand-red"}>{m.free} of {m.available_quantity} free</p>
                <p className="text-slate-500">{formatLKR(m.daily_rate_lkr)}/day</p></button>))}
              {!models.length && <p className="col-span-full text-xs text-slate-400">{validDates ? "Loading bikes…" : "Choose dates to see free bikes"}</p>}</div></div>

          <div className="grid grid-cols-3 gap-2">
            {!edit && <label className={lbl}>Quantity<input inputMode="numeric" className={inp} value={f.qty} onChange={(e) => set("qty", e.target.value.replace(/\D/g, "").slice(0, 2))} /></label>}
            <label className={`${lbl} ${edit ? "col-span-3" : "col-span-2"}`}>Plan<select className={inp} value={f.plan} onChange={(e) => set("plan", e.target.value)}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
          </div>
          {tooMany && <p className="text-xs font-bold text-brand-red">Only {model!.free} free for these dates</p>}

          {model && validDates && <><PriceEdit plan={f.plan} base={base} units={units} value={price} onChange={setPrice} />{qty > 1 && <p className="text-[11px] text-slate-500">This price is for each bike.</p>}</>}

          {edit && !locTouched && <p className="text-[11px] text-slate-500">Pickup / drop-off stay as booked unless you change them below.</p>}
          <div className="grid grid-cols-2 gap-2">
            {(["pickup_location", "dropoff_location"] as const).map((k) => <label key={k} className={lbl}>{k === "pickup_location" ? "Pickup" : "Drop-off"}
              <select className={inp} value={f[k]} onChange={(e) => { setLocTouched(true); set(k, e.target.value); }}>{locs.map((l) => { const c = k === "pickup_location" ? l.pickup_charge_lkr : l.dropoff_charge_lkr; return <option key={l.id} value={l.id}>{l.name}{c ? ` (+${c})` : ""}</option>; })}</select></label>)}
          </div>
          {!edit && <div className="grid grid-cols-2 gap-2">
            <label className={lbl}>Advance paid (optional)<input inputMode="numeric" className={inp} placeholder="0" value={f.advance} onChange={(e) => set("advance", e.target.value.replace(/\D/g, ""))} /></label>
            <label className={lbl}>Method<select className={inp} value={f.method} onChange={(e) => set("method", e.target.value)}><option value="cash">Cash</option><option value="bank transfer">Bank transfer</option><option value="card">Card</option></select></label>
          </div>}
          <label className={lbl}>Notes (optional)<input className={inp} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></label>

          {estimate > 0 && <div className="flex justify-between rounded-xl bg-slate-900 p-3 text-white"><span className="text-sm">Estimated rental{qty > 1 ? ` (${qty} bikes)` : ""}</span><b>{formatLKR(estimate)}</b></div>}
          {!edit && <>
            <label className="flex items-start gap-2 rounded-xl border-2 border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900"><input type="checkbox" className="mt-0.5 h-5 w-5" checked={terms} onChange={(e) => setTerms(e.target.checked)} />Customer accepts: “Once your booking is confirmed, cancellations, refunds and changes to the booking are not permitted.”</label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" className="h-4 w-4" checked={sms} onChange={(e) => setSms(e.target.checked)} />Send SMS confirmation to the customer</label>
          </>}
          {msg && <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-brand-red">{msg}</p>}
          <button disabled={busy || !f.customer_name.trim() || !f.phone.trim() || !f.model_id || !validDates || tooMany || !terms} onClick={save}
            className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white disabled:opacity-40">{busy ? "Saving…" : edit ? "Save changes" : `Confirm booking${qty > 1 ? ` (${qty} bikes)` : ""}`}</button>
        </div>}
      </div>
    </div>
  );
}
