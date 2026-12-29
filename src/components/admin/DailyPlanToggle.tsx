"use client";
import { useEffect, useState } from "react";

export function DailyPlanToggle() {
  const [s, setS] = useState<{ off: boolean; until: string } | null>(null);
  const [until, setUntil] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/admin/daily-plan").then(async (r) => { if (!r.ok) return; const d = await r.json(); setS(d); setUntil(d.until); }).catch(() => null); }, []);
  async function save(off: boolean) {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/admin/daily-plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ off, until }) });
      const d = await r.json();
      if (!r.ok) setMsg(d.error); else { setS(d); setUntil(d.until); setMsg("Saved ✓"); }
    } catch { setMsg("Network error — not saved"); }
    setBusy(false);
  }
  if (!s) return null;
  const tomorrow = new Date(Date.now() + 5.5 * 3.6e6 + 864e5).toISOString().slice(0, 10);
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold">Daily Plan: <span className={s.off ? "text-brand-red" : "text-emerald-600"}>{s.off ? "OFF" : "ON"}</span></p>
          <p className="text-xs text-slate-500">{s.off ? (s.until ? `Turns back on automatically on ${s.until}` : "Off until you turn it on") : "Customers can book daily rentals on the website"}. Weekly & monthly are not affected.</p>
        </div>
        <button onClick={() => save(!s.off)} disabled={busy} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${s.off ? "bg-emerald-600" : "bg-brand-red"}`}>{s.off ? "Resume" : "Pause"}</button>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold text-slate-600">Auto turn on date (optional)
          <input type="date" min={tomorrow} value={until} onChange={(e) => setUntil(e.target.value)} className="mt-1 block rounded-lg border px-3 py-2 text-sm font-normal" /></label>
        {s.off && <button onClick={() => save(true)} disabled={busy} className="rounded-lg border px-3 py-2 text-sm font-bold disabled:opacity-50">Update date</button>}
        {msg && <span className="text-sm font-semibold text-slate-700">{msg}</span>}
      </div>
    </div>
  );
}
