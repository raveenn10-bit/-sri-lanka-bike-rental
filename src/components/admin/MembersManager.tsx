"use client";
import { useEffect, useState } from "react";
type M = { id?: string; full_name: string; nic?: string; phone: string; whatsapp?: string; email?: string; address?: string; bookings?: number };
export function MembersManager() {
  const [rows, setRows] = useState<M[]>([]); const [f, setF] = useState<M | null>(null); const [msg, setMsg] = useState(""); const [q, setQ] = useState("");
  const load = async () => { const r = await fetch("/api/admin/members"); const d = await r.json(); r.ok ? setRows(d.members) : setMsg(d.error); };
  useEffect(() => { load(); }, []);
  async function save() {
    const r = await fetch("/api/admin/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json(); if (!r.ok) return setMsg(d.error); setMsg("Saved ✓"); setF(null); load();
  }
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";
  const list = rows.filter((m) => !q || [m.full_name, m.nic, m.phone].join(" ").toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input placeholder="Search name, NIC, phone…" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " max-w-sm"} />
        <button onClick={() => setF({ full_name: "", phone: "" })} className="rounded-lg bg-brand-red px-4 py-2 text-sm font-bold text-white">+ Add member</button>
        {msg && <span className="self-center text-sm font-semibold text-brand-deep">{msg}</span>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => (
          <div key={m.id} className="rounded-2xl border bg-white p-4">
            <p className="font-extrabold">{m.full_name}</p>
            <p className="text-xs text-slate-500">NIC {m.nic || "—"} • {m.phone}</p>
            <p className="text-xs text-slate-500">{m.email} {m.address}</p>
            <div className="mt-2 flex items-center justify-between text-xs"><span className="font-bold">{m.bookings ?? 0} bookings</span>
              <button onClick={() => setF(m)} className="font-bold text-brand-red">Edit</button></div>
          </div>))}
        {!list.length && <p className="text-sm text-slate-400">No members yet</p>}
      </div>
      {f && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onClick={() => setF(null)}>
        <div className="w-full max-w-lg space-y-2 rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-lg font-extrabold">{f.id ? "Edit member" : "Add member"}</h2>
          {(["full_name", "nic", "phone", "whatsapp", "email", "address"] as const).map((k) =>
            <input key={k} placeholder={k.replace("_", " ")} className={inp} value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setF(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button>
            <button onClick={save} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white">Save</button></div>
        </div></div>}
    </div>
  );
}
