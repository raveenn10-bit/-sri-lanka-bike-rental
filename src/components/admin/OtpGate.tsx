"use client";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
/** Send + verify an SMS OTP for a phone. Calls onChange(otpId) when verified, onChange(null) when phone changes. */
export function OtpGate({ phone, purpose, onChange, trigger = 0, allowSkip = true }: { phone: string; purpose: string; onChange: (id: string | null) => void; trigger?: number; allowSkip?: boolean }) {
  const [required, setRequired] = useState<boolean | null>(null); const [id, setId] = useState(""); const [code, setCode] = useState("");
  const [ok, setOk] = useState(false); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [canSkip, setCanSkip] = useState(false); const [skipped, setSkipped] = useState(false);
  useEffect(() => { fetch("/api/admin/otp").then((r) => r.json()).then((d) => { setRequired(d.required !== false); setCanSkip(d.can_skip === true); }).catch(() => setRequired(true)); }, []);
  useEffect(() => { setOk(false); setSkipped(false); setId(""); setCode(""); setMsg(""); onChange(null); }, [phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const post = async (body: object) => { setBusy(true); const r = await fetch("/api/admin/otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const d = await r.json(); setBusy(false); return { r, d }; };
  const send = async () => { const { r, d } = await post({ action: "send", phone, purpose }); if (!r.ok) return setMsg(d.error); setId(d.id); setCode(""); setMsg(d.sms === "sent" ? `New 6-digit code sent to ${phone} ✓` : `SMS status: ${d.sms}`); };
  // auto-send a fresh random OTP (also when an earlier verification has expired or was used) when the staff member presses Save / Start / Complete
  useEffect(() => { if (trigger > 0 && !busy) { setOk(false); setSkipped(false); setRequired(true); onChange(null); send(); } }, [trigger]); // eslint-disable-line react-hooks/exhaustive-deps
  if (required === false) return null;
  const skip = () => { if (!confirm(`Continue without an OTP for ${phone}? This is saved in the audit log with your name.`)) return; setSkipped(true); setMsg(""); onChange("admin-skip"); };
  if (skipped) return <p className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-bold text-slate-700">OTP skipped by Admin<button type="button" onClick={() => { setSkipped(false); onChange(null); }} className="text-xs underline">Use OTP instead</button></p>;
  if (ok) return <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-bold text-emerald-700"><ShieldCheck className="h-4 w-4" />Phone verified</p>;
  return (
    <div className="space-y-2 rounded-xl border-2 border-amber-200 bg-amber-50 p-3">
      <p className="text-xs font-bold text-amber-800">OTP verification required — ask the customer for the code sent to {phone || "their phone"}</p>
      <div className="flex gap-2">
        <button type="button" disabled={busy || phone.replace(/\D/g, "").length < 9} onClick={send}
          className="shrink-0 rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">{id ? "Resend" : "Send OTP"}</button>
        <input autoFocus={!!id} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="w-full rounded-lg border px-3 py-2 text-sm tracking-widest" />
        <button type="button" disabled={busy || !id || code.length !== 6} onClick={async () => { const { r, d } = await post({ action: "verify", id, code }); if (!r.ok) return setMsg(d.error); setOk(true); onChange(id); }}
          className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Verify</button>
      </div>
      {msg && <p className="text-xs font-semibold text-amber-800">{msg}</p>}
      {allowSkip && canSkip && <button type="button" disabled={busy || phone.replace(/\D/g, "").length < 9} onClick={skip} className="w-full rounded-lg border-2 border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-700 disabled:opacity-40">Skip OTP (Admin)</button>}
    </div>
  );
}
