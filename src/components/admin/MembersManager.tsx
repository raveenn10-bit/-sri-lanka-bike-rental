"use client";
import { useEffect, useRef, useState } from "react";
import { IdCard, Upload, Camera } from "lucide-react";
import { OtpGate } from "./OtpGate";
type M = { id?: string; full_name: string; nic?: string; phone: string; whatsapp?: string; email?: string; address?: string; bookings?: number; id_front_key?: string; id_back_key?: string; licence_key?: string; licence_back_key?: string; bill_key?: string; guarantor_id_front_key?: string; guarantor_id_back_key?: string; guarantor_name?: string; guarantor_nic?: string; guarantor_phone?: string; is_demo?: number; otp_id?: string | null };
const DOCS = [["id_front_key", "NIC / Passport — front"], ["id_back_key", "NIC — back"], ["licence_key", "Licence — front"], ["licence_back_key", "Licence — back"], ["bill_key", "Utility bill / Paysheet"], ["guarantor_id_front_key", "Guarantor ID — front"], ["guarantor_id_back_key", "Guarantor ID — back"]] as const;
const docUrl = (k: string) => `/api/admin/doc?key=${encodeURIComponent(k)}`;

function DocUpload({ value, label, onChange }: { value?: string; label: string; onChange: (k: string) => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function pick(f?: File) { if (!f) return; setBusy(true); setErr(""); const fd = new FormData(); fd.append("file", f); const r = await fetch("/api/admin/doc", { method: "POST", body: fd }); const d = await r.json(); setBusy(false); r.ok ? onChange(d.key) : setErr(d.error); }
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
      {err && <p className="text-[10px] text-brand-red">{err}</p>}
    </div>
  );
}

export function MembersManager() {
  const [rows, setRows] = useState<M[]>([]); const [f, setF] = useState<M | null>(null); const [msg, setMsg] = useState(""); const [q, setQ] = useState("");
  const load = async () => { const r = await fetch("/api/admin/members"); const d = await r.json(); r.ok ? setRows(d.members) : setMsg(d.error); };
  useEffect(() => { load(); }, []);
  const [otpTrig, setOtpTrig] = useState(0); const pending = useRef(false);
  async function save(override?: Partial<M>) {
    const body = { ...f, ...override };
    const r = await fetch("/api/admin/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) { if (/OTP/i.test(d.error)) { pending.current = true; setOtpTrig((t) => t + 1); return setMsg("OTP sent to the customer — enter the 6-digit code to finish saving"); } return setMsg(d.error); } setMsg("Saved ✓ — customer can now sign in on the website with name + NIC"); setF(null); load();
  }
  async function del(m: M) {
    if (!confirm(`Delete ${m.full_name}? Their saved documents are removed too. Past bookings and invoices are kept.`)) return;
    const r = await fetch(`/api/admin/members?id=${m.id}`, { method: "DELETE" }); const d = await r.json();
    setMsg(r.ok ? "Customer deleted ✓" : d.error); if (r.ok) { setF(null); load(); }
  }
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  const list = rows.filter((m) => !q || [m.full_name, m.nic, m.phone].join(" ").toLowerCase().includes(q.toLowerCase()));
  const docs = (m: M) => DOCS.filter(([k]) => m[k]).length;
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input placeholder="Search name, NIC, phone…" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " max-w-sm"} />
        <button onClick={() => setF({ full_name: "", phone: "" })} className="rounded-lg bg-brand-red px-4 py-2 text-sm font-bold text-white">+ Add customer</button>
        {msg && <span className="self-center text-sm font-semibold text-emerald-700">{msg}</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => (
          <div key={m.id} className="rounded-2xl border bg-white p-4">
            <p className="font-extrabold">{m.full_name}</p>
            <p className="text-xs text-slate-500">NIC {m.nic || "—"} • {m.phone}</p>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="font-bold">{m.bookings ?? 0} bookings · <span className={docs(m) ? "text-emerald-600" : "text-amber-600"}>{docs(m)}/7 documents</span></span>
              <span className="flex gap-3">{docs(m) > 0 && <a href={`/pos/docs?customer=${m.id}&auto=1`} target="_blank" rel="noreferrer" className="font-bold text-slate-700">🖨 Print docs</a>}<button onClick={() => setF(m)} className="font-bold text-brand-red">Edit</button><button onClick={() => del(m)} className="font-bold text-slate-400">Delete</button></span></div>
          </div>))}
        {!list.length && <p className="text-sm text-slate-400">No customers yet</p>}
      </div>
      {f && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center" onClick={() => setF(null)}>
        <div className="max-h-[92vh] w-full max-w-lg space-y-2 overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-lg font-extrabold">{f.id ? "Edit customer" : "Add customer"}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {([["full_name", "Full name (as on NIC)"], ["nic", "NIC / Passport no."], ["phone", "Phone"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["address", "Address"]] as const).map(([k, l]) =>
              <label key={k} className="text-xs font-bold text-slate-600">{l}<input className={inp} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
          </div>
          {!f.id && <OtpGate phone={f.phone || ""} purpose="add_customer" trigger={otpTrig} onChange={(id) => { setF((x) => (x ? { ...x, otp_id: id } : x)); if (id && pending.current) { pending.current = false; save({ otp_id: id }); } }} />}
          <p className="pt-1 text-xs font-bold uppercase text-slate-500">Guarantor</p>
          <div className="grid gap-2 sm:grid-cols-3">{([["guarantor_name", "Guarantor name"], ["guarantor_nic", "Guarantor NIC"], ["guarantor_phone", "Guarantor phone"]] as const).map(([k, l]) =>
            <label key={k} className="text-xs font-bold text-slate-600">{l}<input className={inp} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}</div>
          <p className="pt-1 text-xs font-bold uppercase text-slate-500">Documents (private)</p>
          <div className="grid grid-cols-2 gap-2">{DOCS.map(([k, l]) => <DocUpload key={k} label={l} value={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />)}</div>
          {f.id && <a href={`/pos/docs?customer=${f.id}&auto=1`} target="_blank" rel="noreferrer" className="block rounded-lg border py-2 text-center text-xs font-bold">🖨 Print saved documents</a>}
          <p className="text-[11px] text-slate-500">Website login for this customer: their full name + NIC number.</p>
          <div className="flex justify-end gap-2 pt-2">{f.id && <button onClick={() => del(f)} className="mr-auto rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-brand-red">Delete customer</button>}<button onClick={() => setF(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button>
            <button onClick={() => save()} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white">Save</button></div>
        </div></div>}
    </div>
  );
}
