"use client";
import { useEffect, useState } from "react";
import { OtpGate } from "./OtpGate";

/** Fix a wrongly entered customer or guarantor phone. New number is OTP-verified; Admin may skip OTP. */
export function ChangePhone({ customerId, oldPhone, field, label, onDone }: { customerId?: string; oldPhone?: string; field: "phone" | "guarantor_phone"; label: string; onDone?: (p: string) => void }) {
  const [open, setOpen] = useState(false); const [np, setNp] = useState(""); const [otp, setOtp] = useState<string | null>(null);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [admin, setAdmin] = useState(false); const [skip, setSkip] = useState(false);
  useEffect(() => { if (open) fetch("/api/admin/me").then((r) => r.json()).then((a) => setAdmin(a?.role === "admin")).catch(() => null); }, [open]);
  async function save() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/members", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: customerId, phone: oldPhone, action: "change_phone", field, new_phone: np, otp_id: otp, skip_otp: skip }) });
    const d = await r.json(); setBusy(false);
    if (!r.ok) return setMsg(d.error);
    onDone?.(d.phone); setOpen(false); setNp(""); setOtp(null); setSkip(false);
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="mt-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700">📱 Change {label}</button>;
  return (
    <div className="mt-2 space-y-2 rounded-xl border-2 border-blue-200 bg-blue-50 p-3">
      <p className="text-xs font-bold text-blue-900">Change {label}{oldPhone ? ` (now ${oldPhone})` : ""}</p>
      <input inputMode="tel" placeholder="New mobile number" value={np} onChange={(e) => setNp(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-base" />
      {!skip && <OtpGate phone={np} purpose={`change_${field}`} allowSkip={false} onChange={setOtp} />}
      {admin && <label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />Admin: change without OTP</label>}
      {msg && <p className="text-xs font-bold text-brand-red">{msg}</p>}
      <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border bg-white py-2 text-sm font-bold">Cancel</button>
        <button type="button" disabled={busy || !np || (!skip && !otp)} onClick={save} className="rounded-lg bg-blue-600 py-2 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : "Save number"}</button></div>
    </div>
  );
}
