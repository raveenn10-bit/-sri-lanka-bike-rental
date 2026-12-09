"use client";
import { useEffect, useState } from "react";
type R = { id: string; full_name: string; nic: string | null; phone: string; email: string | null; message: string | null; status: string; created_at: string };
export function RequestsPanel() {
  const [rows, setRows] = useState<R[]>([]); const [msg, setMsg] = useState(""); const [nic, setNic] = useState<Record<string, string>>({});
  const load = () => fetch("/api/admin/requests").then(async (r) => { const j = await r.json(); r.ok ? setRows(j.requests) : setMsg(j.error); });
  useEffect(() => { load(); }, []);
  const act = async (id: string, action: string) => { const r = await fetch("/api/admin/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, nic: nic[id] }) }); const j = await r.json(); setMsg(r.ok ? (action === "approve" ? "Approved ✓ — customer can sign in with name + NIC" : "Rejected") : j.error); load(); };
  return (
    <div className="space-y-3">
      <p className="rounded-2xl border bg-white p-3 text-sm text-slate-600">Account requests from the website. <b>Approve</b> creates the customer — they then sign in with their <b>full name + NIC</b>.</p>
      {msg && <p className="text-sm font-semibold text-emerald-700">{msg}</p>}
      <div className="grid gap-3 md:grid-cols-2">{rows.map((r) => (
        <div key={r.id} className="rounded-2xl border bg-white p-4">
          <div className="flex items-center justify-between"><b>{r.full_name}</b><span className={`rounded-full px-2 text-[10px] font-bold uppercase ${r.status === "new" ? "bg-amber-100 text-amber-700" : r.status === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100"}`}>{r.status}</span></div>
          <p className="text-sm text-slate-600">{r.phone}{r.email ? ` · ${r.email}` : ""}</p><p className="text-xs text-slate-400">{r.created_at}</p>
          {r.message && <p className="mt-1 rounded-lg bg-slate-50 p-2 text-sm">{r.message}</p>}
          {r.status === "new" && <div className="mt-2 flex flex-wrap gap-2"><input placeholder="NIC" defaultValue={r.nic || ""} onChange={(e) => setNic({ ...nic, [r.id]: e.target.value })} className="w-40 rounded-lg border px-2 py-1.5 text-sm" />
            <button onClick={() => act(r.id, "approve")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Approve</button>
            <button onClick={() => act(r.id, "reject")} className="rounded-lg border px-3 py-1.5 text-xs font-bold">Reject</button>
            <a href={`https://wa.me/${r.phone.replace(/\D/g, "").replace(/^0/, "94")}`} target="_blank" rel="noreferrer" className="rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-bold text-white">WhatsApp</a></div>}
        </div>))}
        {!rows.length && <p className="text-sm text-slate-400">No requests yet</p>}</div>
    </div>
  );
}
