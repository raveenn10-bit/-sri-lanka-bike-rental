"use client";
import { useEffect, useState } from "react";
type S = { id?: string; full_name: string; username: string; role?: string; phone?: string; email?: string; permissions?: string | string[]; is_active?: number | boolean; password?: string };
const LABEL: Record<string, string> = { rentals: "Rentals", pos: "POS", customers: "Customers", finance: "Finance", fleet: "Fleet & Workshop", reports: "Reports", website: "Website", sms: "SMS" };
export function StaffManager() {
  const [rows, setRows] = useState<S[]>([]); const [sections, setSections] = useState<string[]>([]); const [f, setF] = useState<S | null>(null); const [msg, setMsg] = useState("");
  const load = async () => { const r = await fetch("/api/admin/staff"); const d = await r.json(); if (!r.ok) return setMsg(d.error); setRows(d.staff); setSections(d.sections); };
  useEffect(() => { load(); }, []);
  const perms = (s: S) => (Array.isArray(s.permissions) ? s.permissions : String(s.permissions || "").split(",").filter(Boolean));
  async function save() {
    const r = await fetch("/api/admin/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, permissions: perms(f!), is_active: !!f!.is_active }) });
    const d = await r.json(); if (!r.ok) return setMsg(d.error); setF(null); setMsg("Saved ✓"); load();
  }
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-white p-4"><p className="mr-auto text-sm text-slate-600">Staff log in at <b>/erp/login</b> with their username. Tick the sections each person may use.</p>
        <button onClick={() => setF({ full_name: "", username: "", is_active: true, permissions: ["rentals", "pos", "customers"] })} className="rounded-lg bg-brand-red px-4 py-2 text-sm font-bold text-white">+ Add staff</button></div>
      {msg && <p className="text-sm font-semibold text-brand-deep">{msg}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows.map((s) => (
        <div key={s.id} className="rounded-2xl border bg-white p-4"><div className="flex justify-between"><p className="font-extrabold">{s.full_name}</p><span className={`rounded-full px-2 text-xs font-bold ${s.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100"}`}>{s.is_active ? "Active" : "Disabled"}</span></div>
          <p className="text-xs text-slate-500">@{s.username || "—"} · {s.role}</p>
          <div className="mt-2 flex flex-wrap gap-1">{perms(s).map((p) => <span key={p} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold">{LABEL[p] ?? p}</span>)}</div>
          <button onClick={() => setF({ ...s, password: "" })} className="mt-2 text-xs font-bold text-brand-red">Edit access</button></div>))}
        {!rows.length && <p className="text-sm text-slate-400">No staff yet</p>}</div>
      {f && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onClick={() => setF(null)}>
        <div className="max-h-[90vh] w-full max-w-md space-y-2 overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h3 className="text-lg font-extrabold">{f.id ? "Edit staff" : "Add staff"}</h3>
          <input placeholder="Full name" className={inp} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} />
          <input placeholder="Username" className={inp} value={f.username || ""} onChange={(e) => setF({ ...f, username: e.target.value })} />
          <input type="password" placeholder={f.id ? "New password (leave blank to keep)" : "Password (min 8)"} className={inp} value={f.password || ""} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <input placeholder="Phone" className={inp} value={f.phone || ""} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <select className={inp} value={f.role || "employee"} onChange={(e) => setF({ ...f, role: e.target.value })}>{["employee", "cashier", "mechanic", "manager"].map((r) => <option key={r}>{r}</option>)}</select>
          <p className="pt-1 text-xs font-bold uppercase text-slate-500">Access</p>
          <div className="grid grid-cols-2 gap-2">{sections.map((s) => <label key={s} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <input type="checkbox" checked={perms(f).includes(s)} onChange={(e) => setF({ ...f, permissions: e.target.checked ? [...perms(f), s] : perms(f).filter((p) => p !== s) })} />{LABEL[s]}</label>)}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} />Account active</label>
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setF(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button><button onClick={save} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white">Save</button></div>
        </div></div>}
    </div>
  );
}
