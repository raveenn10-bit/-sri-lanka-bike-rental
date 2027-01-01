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
  const [out, setOut] = useState<Record<string, number>>({}); // bikes out on rent, per model
  useEffect(() => { if (table === "bike_models") fetch("/api/pos/fleet").then((r) => (r.ok ? r.json() : null)).then((d) => d && setOut(Object.fromEntries(d.models.map((m: { id: string; out: unknown[] }) => [m.id, m.out.length])))).catch(() => null); }, [table, rows]);
  const outNow = edit?.id ? out[String(edit.id)] ?? 0 : 0;
  const canWrite = !cfg.readOnly && (!cfg.adminOnly || role === "admin");
  async function save() {
    const r = await fetch(`/api/admin/data/${table}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(edit) });
    const d = await r.json(); if (!r.ok) return setMsg(d.error); setEdit(null); setMsg("Saved ✓"); load();
  }
  async function del(id: string) { if (!confirm("Delete this record?")) return; const r = await fetch(`/api/admin/data/${table}?id=${id}`, { method: "DELETE" }); const d = await r.json(); setMsg(r.ok ? "Deleted" : d.error); load(); }
  const show = (c: (typeof cfg.cols)[number], v: unknown) => c.type === "image" ? (v ? "🖼️" : "—") : c.type === "model" ? models.find((m) => m.id === v)?.name ?? String(v ?? "") : c.type === "bool" ? (v ? "✓" : "—") : c.type === "number" && /lkr|cost|labour|parts|amount/i.test(c.key + c.label) && v != null ? formatLKR(Number(v)) : String(v ?? "");
  const list = rows.filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const inp = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm";
  return (
    <div className="md:rounded-2xl md:border md:border-slate-200 md:bg-white md:p-4 md:shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-base font-extrabold text-brand-charcoal">{cfg.title} <span className="text-xs font-semibold text-slate-400">({list.length})</span></h2>
        {canWrite && <button onClick={() => setEdit({})} className="rounded-xl bg-brand-red px-4 py-2.5 text-sm font-bold text-white shadow">+ Add</button>}
        <input placeholder="🔍 Search…" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " w-full bg-white py-2.5 md:max-w-[240px]"} />
      </div>
      {msg && <p className="mb-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{msg}</p>}
      {/* Phone: cards */}
      <div className="space-y-2 md:hidden">
        {list.map((r) => { const [first, ...rest] = cfg.cols; return (
          <div key={String(r.id)} className="rounded-2xl bg-white p-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 break-words text-base font-extrabold text-slate-900">{show(first, r[first.key]) || "—"}{r.is_demo === 1 && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] font-bold text-amber-700">DEMO</span>}</p>
              {canWrite && <div className="flex shrink-0 gap-1"><button onClick={() => setEdit(r)} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-brand-red">Edit</button>
                {role === "admin" && table !== "bike_models" && <button onClick={() => del(String(r.id))} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-bold text-slate-500">✕</button>}</div>}
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">{rest.filter((c) => r[c.key] !== null && r[c.key] !== undefined && r[c.key] !== "").map((c) => (
              <div key={c.key} className="min-w-0"><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{c.label}</dt>
                <dd className="break-words text-sm font-semibold text-slate-700">{show(c, r[c.key])}{c.key === "qty" && Number(r.qty) <= Number(r.reorder_level) && <span className="ml-1 rounded bg-red-100 px-1 text-[10px] font-bold text-brand-red">LOW</span>}</dd></div>))}</dl>
          </div>); })}
        {!list.length && <p className="rounded-2xl bg-white p-8 text-center text-sm text-slate-400">No records yet</p>}
      </div>
      <div className="hidden overflow-x-auto md:block">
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
      {edit && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-3" onClick={() => setEdit(null)}>
        <div className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
          <h3 className="text-lg font-extrabold">{edit.id ? "Edit" : "Add"} — {cfg.title}</h3>
          {cfg.cols.map((c) => c.key === "available_quantity" ? <div key={c.key} className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-3">
            <label className="block text-xs font-bold text-emerald-900">In the shop now (do not count rented-out bikes)
              <input type="number" min={0} inputMode="numeric" className={inp + " bg-white"} value={String(edit.in_shop ?? (edit.id ? Math.max(0, (Number(edit[c.key]) || 0) - outNow) : ""))} onChange={(e) => setEdit({ ...edit, in_shop: e.target.value })} /></label>
            <p className="mt-1 text-xs text-slate-600">Out on rent: <b>{outNow}</b> · Total: <b>{edit.in_shop !== undefined && edit.in_shop !== "" ? Number(edit.in_shop) + outNow : Number(edit[c.key]) || 0}</b></p>
          </div> : <label key={c.key} className="block text-xs font-bold text-slate-600">{c.label}
            {c.type === "image" ? <ImageUpload value={String(edit[c.key] ?? "")} onChange={(u) => setEdit({ ...edit, [c.key]: u })} />
              : c.type === "model" ? <select className={inp} value={String(edit[c.key] ?? "")} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.value })}><option value="" />{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              : c.type === "select" ? <select className={inp} value={String(edit[c.key] ?? "")} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.value })}><option value="" />{c.options!.map((o) => <option key={o}>{o}</option>)}</select>
              : c.type === "bool" ? <input type="checkbox" className="ml-2" checked={!!edit[c.key]} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.checked })} />
              : <input type={c.type === "number" ? "number" : c.type === "date" ? "date" : "text"} className={inp} value={String(edit[c.key] ?? "")} onChange={(e) => setEdit({ ...edit, [c.key]: e.target.value })} />}</label>)}
          <div className="sticky bottom-0 -mx-5 grid grid-cols-2 gap-2 border-t bg-white px-5 pt-3 sm:static sm:mx-0 sm:flex sm:justify-end sm:border-0 sm:px-0"><button onClick={() => setEdit(null)} className="rounded-xl border px-4 py-3 text-sm font-bold sm:py-2">Cancel</button>
            <button onClick={save} className="rounded-xl bg-brand-red px-5 py-3 text-sm font-bold text-white sm:py-2">Save</button></div>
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
