"use client";
import { useState } from "react";

/** Admin only: remove (or restore) the late fee of one booking. */
export function LateWaiveButton({ id, waived, onDone }: { id: string; waived: boolean; onDone: (waived: number) => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function toggle() {
    if (!confirm(waived ? "Charge the late fee again for this booking?" : "Remove the late fee for this booking? No late fee or late SMS for this customer.")) return;
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/admin/late-waive", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, waived: !waived }) });
      const d = await r.json();
      if (r.ok) onDone(d.waived); else setErr(d.error);
    } catch { setErr("Network error — not saved"); }
    setBusy(false);
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2 print:hidden">
      <button type="button" onClick={toggle} disabled={busy} className={`rounded-xl border-2 px-3 py-2 text-xs font-extrabold disabled:opacity-50 ${waived ? "border-emerald-500 text-emerald-700" : "border-amber-500 text-amber-700"}`}>{waived ? "✓ Late fee removed — undo" : "Remove late fee"}</button>
      {err && <span className="text-xs font-bold text-brand-red">{err}</span>}
    </span>
  );
}
