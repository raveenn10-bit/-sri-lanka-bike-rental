"use client";
import { useState } from "react";

const wa = (phone: string) => { const d = String(phone || "").replace(/\D/g, ""); return d.startsWith("94") ? d : d.startsWith("0") ? "94" + d.slice(1) : d; };

/** Booking confirmation: copy, WhatsApp, or (re)send by SMS. */
export function ConfirmShare({ text, phone, bookingId }: { text: string; phone: string; bookingId?: string }) {
  const [msg, setMsg] = useState("");
  async function resend() {
    if (!bookingId) return;
    const r = await fetch("/api/pos/bookings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: bookingId, action: "confirm", send_sms: "1" }) });
    const d = await r.json(); setMsg(r.ok ? (d.sms === "sent" ? "SMS sent ✓" : "SMS could not be sent — use WhatsApp") : d.error);
  }
  return (
    <div className="space-y-2">
      <pre className="whitespace-pre-wrap rounded-xl border bg-slate-50 p-3 text-sm text-slate-800">{text}</pre>
      <div className="grid grid-cols-3 gap-2 text-sm font-bold">
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setMsg("Copied ✓"); } catch { setMsg("Select the text above and copy"); } }} className="rounded-xl border py-2.5">📋 Copy</button>
        <a href={`https://wa.me/${wa(phone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-emerald-600 py-2.5 text-center text-white">WhatsApp</a>
        {bookingId ? <button type="button" onClick={resend} className="rounded-xl bg-slate-900 py-2.5 text-white">📱 SMS</button> : <a href={`sms:${phone}?body=${encodeURIComponent(text)}`} className="rounded-xl bg-slate-900 py-2.5 text-center text-white">📱 SMS</a>}
      </div>
      {msg && <p className="text-xs font-bold text-emerald-700">{msg}</p>}
    </div>
  );
}
