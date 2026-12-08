"use client";
import { useCallback, useEffect, useState } from "react";
import { TABLES } from "@/lib/admin/modules";
import { formatLKR } from "@/lib/utils";
import { ImageUpload } from "./ImageUpload";
type Row = Record<string, unknown> & { id?: string };

export function ModuleTable({ table }: { table: keyof typeof TABLES }) {
  const cfg = TABLES[table];
  const [rows, setRows] = useState<Row[]>([]); const [role, setRole] = useState(""); const [edit, setEdit] = useState<Row | null>(null); const [msg, setMsg] = useState(""); const [q, setQ] = useState("");
  const load = useCallback(async () => { const r = await fetch(`/api/admin/data/${table}`); const d = await r.json(); if (!r.ok) return setMsg(d.error); setRows(d.rows); setRole(d.role); }, [table]);
  useEffect(() => { load(); }, [load]);
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => { if (cfg.cols.some((c) => c.type === "model")) fetch("/api/pos").then((r) => r.json()).then((d) => setModels(d.bikes || [])); }, [cfg]);
  const canWrite = !cfg.readOnly && (!cfg.adminOnly || role === "admin");
  async function save() {
    const r = await fetch(`/api/admin/data/${table}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(edit) });
    const d = await r.json(); if (!r.ok) return setMsg(d.error); setEdit(null); setMsg("Saved ✓"); load();
  }
  async function del(id: string) { if (!confirm("Delete this record?")) return; const r = await fetch(`/api/admin/data/${table}?id=${id}`, { method: "DELETE" }); const d = await r.json(); setMsg(r.ok ? "Deleted" : d.error); load(); }
  const show = (c: (typeof cfg.cols)[number], v: unknown) => c.type === "image" ? (v ? "🖼️" : "—") : c.type === "model" ? models.find((m) => m.id === v)?.name ?? String(v ?? "") : c.type === "bool" ? (v ? "✓" : "—") : c.type === "number" && /lkr|cost|labour|parts|amount/i.test(c.key + c.label) && v != null ? formatLKR(Number(v)) : String(v ?? "");
  const list = rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-base font-extrabold text-brand-charcoal">{cfg.title}</h2>
        <input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " max-w-[200px]"} />
        {canWrite && <button onClick={() => setEdit({})} className="rounded-lg bg-brand-red px-3 py-2 text-xs font-bold text-white">+ Add</button>}
      </div>
      {msg && <p className="mb-2 text-xs font-semibold text-brand-deep">{msg}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{cfg.cols.map((c) => <th key={c.key} className="px-3 py-2">{c.label}</th>)}{canWrite && <th />}</tr></thead>
          <tbody>{list.map((r) => (
            <tr key={String(r.id)} className="border-t">
              {cfg.cols.map((c) => <td key={c.key} className="max-w-[260px] truncate px-3 py-2">{show(c, r[c.key])}{c.key === "qty" && Number(r.qty) <= Number(r.reorder_level) && <span className="ml-1 rounded bg-red-100 px-1 text-[10px] font-bold text-brand-red">LOW</span>}{r.is_demo === 1 && c === cfg.cols[0] && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-700">DEMO</span>}</td>)}
              {canWrite && <td className="whitespace-nowrap px-3 py-2 text-xs font-bold"><button onClick={() => setEdit(r)} className="mr-2 text-brand-red">Edit</button>
                {role === "admin" && table !== "bike_models" && <button onClick={() => del(String(r.id))} className="text-slate-500">Delete</button>}</td>}
            </tr>))}
            {!list.length && <tr><td colSpan={cfg.cols.length + 1} className="px-3 py-8 text-center text-slate-400">No records yet</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onClick={() => setEdit(null)}>
        <div className="max-h-[90vh] w-full max-w-lg space-y-2 overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h3 className="text-lg font-extrabold">{edit.id ? "Edit" : "Add"} — {cfg.title}</h3>
          {cfg.cols.map((c) => <label key={c.key} className="block text-xs font-bold text-slate-600">{c.label}
            {c.type === "image" ? <ImageUpload value={String(edit[c.key] ?? "")} onChange={(u) => setEdit({ ...edit, [c.key]: u })} />
              : c.type === "model" ? <select className={inp} value={String(edit[c.key] ?? "")} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.value })}><option value="" />{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              : c.type === "select" ? <select className={inp} value={String(edit[c.key] ?? "")} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.value })}><option value="" />{c.options!.map((o) => <option key={o}>{o}</option>)}</select>
              : c.type === "bool" ? <input type="checkbox" className="ml-2" checked={!!edit[c.key]} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.checked })} />
              : <input type={c.type === "number" ? "number" : c.type === "date" ? "date" : "text"} className={inp} value={String(edit[c.key] ?? "")} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.value })} />}</label>)}
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setEdit(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button>
            <button onClick={save} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white">Save</button></div>
        </div></div>}
    </div>
  );
}

export function ReportsPanel() {
  const [d, setD] = useState<Record<string, number> | null>(null); const [msg, setMsg] = useState("");
  useEffect(() => { fetch("/api/admin/reports").then(async (r) => { const j = await r.json(); r.ok ? setD(j) : setMsg(j.error); }); }, []);
  if (!d) return <p className="text-sm text-slate-500">{msg || "Loading…"}</p>;
  const cards: [string, string][] = [["Total bookings", String(d.bookings)], ["Active rentals", String(d.active)], ["Pending approval", String(d.pending)], ["Customers", String(d.customers)],
    ["Collected", formatLKR(d.collected)], ["Approved expenses", formatLKR(d.expenses)], ["Workshop costs", formatLKR(d.workshop)], ["Net (collected − costs)", formatLKR(d.collected - d.expenses - d.workshop)],
    ["Stock value", formatLKR(d.stockValue)], ["Low-stock parts", String(d.lowStock)]];
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{cards.map(([l, v]) => <div key={l} className="rounded-2xl border bg-white p-4"><p className="text-xs font-bold uppercase text-slate-500">{l}</p><p className="mt-1 text-xl font-extrabold">{v}</p></div>)}</div>;
}

export function DemoControls() {
  const [msg, setMsg] = useState("");
  const run = async (method: "POST" | "DELETE") => {
    if (method === "DELETE" && !confirm("Delete ALL demo records? Real data is not touched.")) return;
    const r = await fetch("/api/admin/demo", { method }); const j = await r.json(); setMsg(r.ok ? (method === "POST" ? "Demo data loaded ✓ — refresh modules" : "Demo data deleted ✓") : j.error);
  };
  return <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm">
    <b className="text-amber-800">Test data:</b>
    <button onClick={() => run("POST")} className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white">Load demo data</button>
    <button onClick={() => run("DELETE")} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white">Delete demo data</button>
    <span className="text-xs text-amber-800">{msg}</span></div>;
}
