"use client";
import { useEffect, useState } from "react";
import { formatLKR } from "@/lib/utils";
/** Refundable deposit of a rental that has started. Everyone sees it; only the Admin can correct it (saved in the audit log). */
export function DepositEdit({ id, value, admin, onSaved }: { id: string; value: number; admin: boolean; onSaved: (v: number) => void }) {
  const [v, setV] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  useEffect(() => { setV(null); setMsg(""); }, [id]);
  async function save() {
    if (v === null || v === "") return setMsg("Enter the deposit (0 if none was taken)");
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/admin/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, deposit_lkr: v }) });
      const d = await r.json(); if (!r.ok) return setMsg(d.error || "Could not save");
      onSaved(Number(v)); setV(null); setMsg("Deposit updated ✓");
    } catch { setMsg("Could not save — check the internet connection and try again"); } finally { setBusy(false); }
  }
  return (
    <div className="rounded-2xl bg-white p-3 text-sm">
      <div className="flex items-center justify-between gap-2"><span className="font-bold text-slate-600">Refundable deposit</span><span className="flex items-center gap-2"><b className="text-base">{formatLKR(value)}</b>
        {admin && v === null && <button type="button" onClick={() => { setV(String(value)); setMsg(""); }} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-brand-red">Edit</button>}</span></div>
      {v !== null && <div className="mt-2 flex gap-2"><input autoFocus inputMode="numeric" aria-label="New deposit (Rs)" className="w-full rounded-xl border px-3 py-2.5 text-base font-bold" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} />
        <button type="button" disabled={busy} onClick={save} className="shrink-0 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
        <button type="button" onClick={() => { setV(null); setMsg(""); }} className="shrink-0 rounded-xl border px-3 text-sm font-bold">Cancel</button></div>}
      {msg && <p role="status" className={`mt-2 text-xs font-bold ${/✓/.test(msg) ? "text-emerald-700" : "text-brand-red"}`}>{msg}</p>}
    </div>);
}
