"use client";
import { useEffect, useState } from "react";
import { ALL_PLANS, PLAN_INFO, type PlanKms } from "@/lib/planInfo";
import type { RentalPlan } from "@/types/database";

type Data = { state: Record<RentalPlan, { off: boolean; until: string }>; helmetRate: number; kms: PlanKms };

export function PlanSettingsCard() {
  const [s, setS] = useState<Data | null>(null);
  const [dates, setDates] = useState<Record<string, string>>({}); const [kms, setKms] = useState<Record<string, string>>({}); const [rate, setRate] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const load = (d: Data) => { setS(d); setRate(String(d.helmetRate)); setKms(Object.fromEntries(ALL_PLANS.map((p) => [p, d.kms[p] ? String(d.kms[p]) : ""]))); setDates(Object.fromEntries(ALL_PLANS.map((p) => [p, d.state[p].until]))); };
  useEffect(() => { fetch("/api/admin/plans").then(async (r) => { if (r.ok) load(await r.json()); }).catch(() => null); }, []);
  async function save(body: object) {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/admin/plans", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) setMsg(d.error); else { load(d); setMsg("Saved ✓"); }
    } catch { setMsg("Network error — not saved"); }
    setBusy(false);
  }
  if (!s) return null;
  const tomorrow = new Date(Date.now() + 5.5 * 3.6e6 + 864e5).toISOString().slice(0, 10);
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <p className="text-sm font-extrabold">Rental plans on the website</p>
      <p className="text-xs text-slate-500">A plan that is OFF is hidden from customers. The date is optional: the plan turns back on by itself that day.</p>
      <div className="mt-2 divide-y">
        {ALL_PLANS.map((p) => { const { off, until } = s.state[p]; return (
          <div key={p} className="flex flex-wrap items-center gap-2 py-2.5">
            <p className="w-32 text-sm font-bold">{PLAN_INFO[p].label}: <span className={off ? "text-brand-red" : "text-emerald-600"}>{off ? "OFF" : "ON"}</span></p>
            <input type="date" aria-label={`${PLAN_INFO[p].label} auto turn on date`} min={tomorrow} value={dates[p] || ""} onChange={(e) => setDates({ ...dates, [p]: e.target.value })} className="rounded-lg border px-2 py-1.5 text-sm" />
            {off && (dates[p] || "") !== until && <button onClick={() => save({ plan: p, off: true, until: dates[p] })} disabled={busy} className="rounded-lg border px-3 py-1.5 text-sm font-bold disabled:opacity-50">Update date</button>}
            <button onClick={() => save({ plan: p, off: !off, until: dates[p] })} disabled={busy} className={`ml-auto rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-50 ${off ? "bg-emerald-600" : "bg-brand-red"}`}>{off ? "Turn on" : "Turn off"}</button>
          </div>); })}
      </div>
      <div className="mt-2 border-t pt-3">
        <p className="text-xs font-bold text-slate-600">Kilometres included (blank = Unlimited)</p>
        <div className="mt-1 grid gap-2 sm:grid-cols-3">
          {ALL_PLANS.map((p) => { const cur = s.kms[p] ? String(s.kms[p]) : ""; const v = kms[p] ?? ""; return (
            <label key={p} className="text-xs font-bold text-slate-600">{PLAN_INFO[p].label}
              <span className="mt-1 flex items-center gap-2">
                <input inputMode="numeric" placeholder="Unlimited" value={v} onChange={(e) => setKms({ ...kms, [p]: e.target.value.replace(/\D/g, "") })} className="w-full min-w-0 rounded-lg border px-3 py-2 text-sm font-normal" />
                <button type="button" onClick={() => save({ plan: p, km: Number(v) || 0 })} disabled={busy || v === cur} className="shrink-0 rounded-xl bg-brand-charcoal px-3 py-2 text-sm font-bold text-white disabled:opacity-40">Save</button>
              </span></label>); })}
        </div>
        <p className="mt-1 text-[11px] text-slate-500">Shown on the website and used for new bookings. Existing bookings keep the km they were made with.</p>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2 border-t pt-3">
        <label className="text-xs font-bold text-slate-600">Extra helmet (Rs per day each)
          <input inputMode="numeric" value={rate} onChange={(e) => setRate(e.target.value)} className="mt-1 block w-32 rounded-lg border px-3 py-2 text-sm font-normal" /></label>
        <button onClick={() => save({ helmetRate: rate })} disabled={busy} className="rounded-xl bg-brand-charcoal px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Save price</button>
        {msg && <span className="text-sm font-semibold text-slate-700">{msg}</span>}
      </div>
    </div>
  );
}
