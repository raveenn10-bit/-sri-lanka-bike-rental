"use client";
import { useEffect, useRef, useState } from "react";
import { IdCard, Upload, Camera } from "lucide-react";
import { OtpGate } from "./OtpGate";
import { ChangePhone } from "./ChangePhone";
import { uploadFile } from "@/lib/uploadFile";
type M = { id?: string; full_name: string; nic?: string; phone: string; whatsapp?: string; email?: string; address?: string; bookings?: number; id_front_key?: string; id_back_key?: string; licence_key?: string; licence_back_key?: string; bill_key?: string; guarantor_id_front_key?: string; guarantor_id_back_key?: string; guarantor_name?: string; guarantor_nic?: string; guarantor_phone?: string; is_demo?: number; otp_id?: string | null; guarantor_otp_id?: string | null; customer_type?: string; photo_key?: string; is_banned?: number; ban_reason?: string; banned_by?: string; avg_rating?: number | null; ratings?: number };
const DOCS = [["id_front_key", "NIC / Passport — front"], ["id_back_key", "NIC — back"], ["licence_key", "Licence — front"], ["licence_back_key", "Licence — back"], ["bill_key", "Utility bill / Paysheet"], ["guarantor_id_front_key", "Guarantor ID — front"], ["guarantor_id_back_key", "Guarantor ID — back"]] as const;
const FOREIGN_DOCS = ["id_front_key", "id_back_key", "licence_key", "licence_back_key"];
const keyDocs = (m: M) => (m.customer_type === "foreign" ? [m.id_front_key, m.licence_key, m.bill_key, m.guarantor_id_front_key] : [m.id_front_key, m.licence_key, m.guarantor_id_front_key, m.bill_key]).filter(Boolean).length;
const docUrl = (k: string) => `/api/admin/doc?key=${encodeURIComponent(k)}`;

function DocUpload({ value, label, onChange, onBusy }: { value?: string; label: string; onChange: (k: string) => void; onBusy: (n: 1 | -1) => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function pick(f?: File) { if (!f) return; setBusy(true); onBusy(1); setErr(""); const d = await uploadFile("/api/admin/doc", f, true); setBusy(false); onBusy(-1); d.key ? onChange(d.key) : setErr(d.error || "Upload failed"); }
  return (
    <div className="rounded-xl border p-2 text-center">
      <p className="mb-1 text-[11px] font-bold text-slate-500">{label}</p>
      {value ? (value.endsWith(".pdf") ? <a href={docUrl(value)} target="_blank" rel="noreferrer" className="block py-6 text-xs font-bold text-brand-red">View PDF</a>
        // eslint-disable-next-line @next/next/no-img-element
        : <a href={docUrl(value)} target="_blank" rel="noreferrer"><img src={docUrl(value)} alt={label} className="mx-auto h-24 w-full rounded-lg object-cover" /></a>)
        : <div className="flex h-24 items-center justify-center rounded-lg bg-slate-50 text-slate-300"><IdCard className="h-8 w-8" /></div>}
      {busy ? <p className="mt-1 py-1.5 text-[11px] font-bold text-slate-500">Uploading…</p> : <div className="mt-1 grid grid-cols-2 gap-1">
        <label className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-slate-800 py-1.5 text-[11px] font-bold text-white"><Camera className="h-3 w-3" />Camera
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label>
        <label className="flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-brand-red py-1.5 text-[11px] font-bold text-white"><Upload className="h-3 w-3" />{value ? "Replace" : "File"}
          <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label></div>}
      {err && <p className="mt-1 text-[11px] font-bold text-brand-red">{err}</p>}
    </div>
  );
}

export function MembersManager({ prefill, onSaved }: { prefill?: Partial<M>; onSaved?: () => void } = {}) {
  const [rows, setRows] = useState<M[]>([]); const [f, setF] = useState<M | null>(prefill ? ({ full_name: "", phone: "", customer_type: "local", ...prefill } as M) : null); const [msg, setMsg] = useState(""); const [q, setQ] = useState("");
  const load = async () => { const r = await fetch("/api/admin/members"); const d = await r.json(); r.ok ? setRows(d.members) : setMsg(d.error); };
  useEffect(() => { load(); }, []);
  const [otpTrig, setOtpTrig] = useState(0); const pending = useRef(false); const [gTrig, setGTrig] = useState(0);
  async function ban(m: M, action: "ban" | "unban") {
    const reason = action === "ban" ? prompt(`Reason for blacklisting ${m.full_name} (fraud, illegal activity, serious misconduct…)`) : "";
    if (action === "ban" && !reason) return;
    const r = await fetch("/api/admin/members", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: m.id, action, reason }) });
    const d = await r.json(); setMsg(r.ok ? (action === "ban" ? "Customer blacklisted" : "Removed from blacklist ✓") : d.error); if (r.ok) { setF(null); load(); }
  }
  const [up, setUp] = useState({ form: 0, n: 0 }); const [saving, setSaving] = useState(false);
  const formId = useRef(0); const inForm = useRef(false);
  if (inForm.current !== !!f) { inForm.current = !!f; formId.current++; } // a late upload must not land in another customer's form
  const setDoc = (k: keyof M, form: number) => (v: string) => { if (form === formId.current) setF((x) => (x ? { ...x, [k]: v } : x)); };
  const busyIn = (form: number) => (n: 1 | -1) => setUp((u) => (u.form === form ? { form, n: Math.max(0, u.n + n) } : form === formId.current ? { form, n: Math.max(0, n) } : u));
  const uploads = up.form === formId.current ? up.n : 0;
  const latest = useRef({ f, uploads }); latest.current = { f, uploads }; // OTP verification finishes later: always save the newest form
  async function save(override?: Partial<M>) {
    if (saving) return;
    if (latest.current.uploads > 0) return setMsg("A photo is still uploading — press Save when it finishes");
    setSaving(true); setMsg("");
    const body = { ...latest.current.f, ...override };
    let r: Response, d: { error: string };
    try {
      r = await fetch("/api/admin/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      d = await r.json();
    } catch { return setMsg("Could not save — check the internet connection and try again"); } finally { setSaving(false); }
    if (!r.ok) { if (/^Guarantor .*OTP/i.test(d.error)) { setGTrig((t) => t + 1); return setMsg("Guarantor OTP required — send the code to the guarantor's phone and verify"); } if (/OTP/i.test(d.error)) { pending.current = true; setOtpTrig((t) => t + 1); return setMsg("OTP sent to the customer — enter the 6-digit code to finish saving"); } return setMsg(d.error); } setMsg("Saved ✓ — customer can now sign in on the website with name + NIC"); setF(null); load(); onSaved?.();
  }
  async function del(m: M) {
    if (!confirm(`Delete ${m.full_name}? Their saved documents are removed too. Past bookings and invoices are kept.`)) return;
    const r = await fetch(`/api/admin/members?id=${m.id}`, { method: "DELETE" }); const d = await r.json();
    setMsg(r.ok ? "Customer deleted ✓" : d.error); if (r.ok) { setF(null); load(); }
  }
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  const list = rows.filter((m) => !q || [m.full_name, m.nic, m.phone].join(" ").toLowerCase().includes(q.toLowerCase()));
  const docs = (m: M) => keyDocs(m);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input placeholder="Search name, NIC, phone…" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " max-w-sm"} />
        <button onClick={() => { setMsg(""); setF({ full_name: "", phone: "", customer_type: "local" }); }} className="rounded-lg bg-brand-red px-4 py-2 text-sm font-bold text-white">+ Add customer</button>
        {msg && <span className="self-center text-sm font-semibold text-emerald-700">{msg}</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => (
          <div key={m.id} className="rounded-2xl border bg-white p-4">
            <p className="flex flex-wrap items-center gap-1 font-extrabold">{m.full_name}<span className="rounded bg-slate-100 px-1.5 text-[10px] uppercase">{m.customer_type === "foreign" ? "Foreign" : "Local"}</span>{m.is_banned ? <span className="rounded bg-brand-red px-1.5 text-[10px] text-white">BLACKLISTED</span> : null}{m.ratings ? <span className="text-xs text-amber-600">★ {m.avg_rating} ({m.ratings})</span> : null}</p>
            {m.is_banned ? <p className="text-xs text-brand-red">{m.ban_reason}</p> : null}
            <p className="text-xs text-slate-500">NIC {m.nic || "—"} • {m.phone}</p>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="font-bold">{m.bookings ?? 0} bookings · <span className={docs(m) ? "text-emerald-600" : "text-amber-600"}>{docs(m)} key documents {m.customer_type === "foreign" ? "" : docs(m) >= 3 ? "✓" : "(need 3)"}</span></span>
              <span className="flex gap-3">{docs(m) > 0 && <a href={`/pos/docs?customer=${m.id}&auto=1`} target="_blank" rel="noreferrer" className="font-bold text-slate-700">🖨 Print docs</a>}<button onClick={() => { setMsg(""); setF(m); }} className="font-bold text-brand-red">Edit</button>{m.is_banned ? <button onClick={() => ban(m, "unban")} className="font-bold text-emerald-700">Unblacklist</button> : <button onClick={() => ban(m, "ban")} className="font-bold text-slate-900">🚫 Blacklist</button>}<button onClick={() => del(m)} className="font-bold text-slate-400">Delete</button></span></div>
          </div>))}
        {!list.length && <p className="text-sm text-slate-400">No customers yet</p>}
      </div>
      {f && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center" onClick={() => setF(null)}>
        <div className="max-h-[92vh] w-full max-w-lg space-y-2 overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-lg font-extrabold">{f.id ? "Edit customer" : "Add customer"}</h2>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{(["local", "foreign"] as const).map((t) => <button key={t} type="button" onClick={() => setF({ ...f, customer_type: t })} className={`rounded-lg py-2 text-sm font-bold ${(f.customer_type || "local") === t ? "bg-white text-brand-red shadow" : "text-slate-500"}`}>{t === "local" ? "🇱🇰 Sri Lankan" : "🌍 Foreign"}</button>)}</div>
          <p className="rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">{f.customer_type === "foreign" ? "Foreign: passport + valid driving licence. No guarantor or utility bill. Deposit LKR 30,000 (or USD equivalent)." : "Sri Lankan: NIC, driving licence, guarantor NIC, utility bill or paysheet (minimum 3 uploads). Deposit LKR 10,000. Customer and guarantor OTP required."}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {([["full_name", "Full name (as on NIC)"], ["nic", "NIC / Passport no."], ["phone", "Phone"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["address", "Address"]] as const).map(([k, l]) =>
              <label key={k} className="text-xs font-bold text-slate-600">{l}<input className={inp + (f.id && k === "phone" ? " bg-slate-50" : "")} readOnly={!!f.id && k === "phone"} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
                {f.id && k === "phone" && <ChangePhone customerId={f.id} oldPhone={f.phone} field="phone" label="customer phone" onDone={(p) => { setF((x) => (x ? { ...x, phone: p } : x)); setMsg("Customer phone updated ✓ (open rentals updated too)"); load(); }} />}</label>)}
          </div>
          {!f.id && <OtpGate phone={f.phone || ""} purpose="add_customer" trigger={otpTrig} onChange={(id) => { setF((x) => (x ? { ...x, otp_id: id } : x)); if (id && pending.current) { pending.current = false; save({ otp_id: id }); } }} />}
          {f.customer_type !== "foreign" && <><p className="pt-1 text-xs font-bold uppercase text-slate-500">Guarantor</p>
          <div className="grid gap-2 sm:grid-cols-3">{([["guarantor_name", "Guarantor name"], ["guarantor_nic", "Guarantor NIC"], ["guarantor_phone", "Guarantor phone"]] as const).map(([k, l]) =>
            <label key={k} className="text-xs font-bold text-slate-600">{l}<input className={inp + (f.id && k === "guarantor_phone" ? " bg-slate-50" : "")} readOnly={!!f.id && k === "guarantor_phone"} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
              {f.id && k === "guarantor_phone" && <ChangePhone customerId={f.id} oldPhone={f.guarantor_phone} field="guarantor_phone" label="guarantor phone" onDone={(p) => { setF((x) => (x ? { ...x, guarantor_phone: p } : x)); setMsg("Guarantor phone updated ✓"); load(); }} />}</label>)}</div>
          {!f.id && <OtpGate phone={f.guarantor_phone || ""} purpose="guarantor" trigger={gTrig} onChange={(id) => setF((x) => (x ? { ...x, guarantor_otp_id: id } : x))} />}</>}
          <p className="pt-1 text-xs font-bold uppercase text-slate-500">Documents (private)</p>
          <div className="grid grid-cols-2 gap-2"><DocUpload label={f.customer_type === "foreign" ? "Photo of customer" : "Photo — customer with guarantor"} value={f.photo_key} onBusy={busyIn(formId.current)} onChange={setDoc("photo_key", formId.current)} />
            {DOCS.filter(([k]) => f.customer_type !== "foreign" || FOREIGN_DOCS.includes(k)).map(([k, l]) => <DocUpload key={k} label={f.customer_type === "foreign" && k === "id_front_key" ? "Passport — photo page" : l} value={f[k]} onBusy={busyIn(formId.current)} onChange={setDoc(k, formId.current)} />)}</div>
          {f.id && <a href={`/pos/docs?customer=${f.id}&auto=1`} target="_blank" rel="noreferrer" className="block rounded-lg border py-2 text-center text-xs font-bold">🖨 Print saved documents</a>}
          <p className="text-[11px] text-slate-500">Website login for this customer: their full name + NIC number.</p>
          {f.id && <div className="flex gap-2">{f.is_banned ? <button onClick={() => ban(f, "unban")} className="rounded-lg border px-3 py-2 text-xs font-bold">Remove from blacklist (admin)</button> : <button onClick={() => ban(f, "ban")} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white">🚫 Blacklist customer</button>}
            {f.is_banned ? <span className="self-center text-xs text-brand-red">Blacklisted by {f.banned_by}: {f.ban_reason}</span> : null}</div>}
          {msg && <p role="status" className="rounded-lg bg-amber-50 p-2 text-sm font-bold text-amber-900">{msg}</p>}
          <div className="flex justify-end gap-2 pt-2">{f.id && <button onClick={() => del(f)} className="mr-auto rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-brand-red">Delete customer</button>}<button onClick={() => setF(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button>
            <button onClick={() => save()} disabled={saving || uploads > 0} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{uploads > 0 ? "Wait — uploading…" : saving ? "Saving…" : "Save"}</button></div>
        </div></div>}
    </div>
  );
}
