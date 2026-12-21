"use client";
import { useEffect, useState } from "react";
import { formatLKR } from "@/lib/utils";

type Part = { id: string; name: string; sku?: string; qty: number; unit_cost_lkr: number | null };
type Job = { id: string; job_date: string; bike: string; work: string; garage?: string; parts_cost_lkr: number; labour_lkr: number; parts_used?: string; created_by?: string };
type Row = { bike?: string; month?: string; jobs: number; parts: number; labour: number };
const today = () => new Date(Date.now() + 5.5 * 3.6e6).toISOString().slice(0, 10);

export function GarageManager({ admin }: { admin: boolean }) {
  const [jobs, setJobs] = useState<Job[]>([]); const [parts, setParts] = useState<Part[]>([]); const [plates, setPlates] = useState<string[]>([]);
  const [rep, setRep] = useState<{ totals: { parts: number; labour: number; jobs: number }; byBike: Row[]; byMonth: Row[] } | null>(null);
  const [f, setF] = useState({ bike: "", job_date: today(), work: "", garage: "", odometer: "", labour: "" });
  const [items, setItems] = useState<{ part_id: string; qty: number; price: number }[]>([]);
  const [msg, setMsg] = useState(""); const [open, setOpen] = useState(false); const [bikeFilter, setBikeFilter] = useState("");
  const load = async () => { const r = await fetch(`/api/admin/garage${admin ? "?report=1" : ""}`); const d = await r.json(); if (!r.ok) return setMsg(d.error); setJobs(d.jobs); setParts(d.parts); setPlates(d.plates); setRep(d.report); };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const partsCost = items.reduce((a, i) => a + i.qty * i.price, 0), labour = Number(f.labour) || 0;
  async function save() {
    const r = await fetch("/api/admin/garage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, items }) });
    const d = await r.json(); if (!r.ok) return setMsg(d.error);
    setMsg(`Saved ✓ Parts ${formatLKR(d.partsCost)} + labour ${formatLKR(d.labour)}`); setOpen(false); setItems([]); setF({ bike: "", job_date: today(), work: "", garage: "", odometer: "", labour: "" }); load();
  }
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  const shown = jobs.filter((j) => !bikeFilter || j.bike?.toUpperCase().includes(bikeFilter.toUpperCase()));
  const Table = ({ rows, k }: { rows: Row[]; k: "bike" | "month" }) => (
    <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-500"><tr>{[k === "bike" ? "Bike" : "Month", "Jobs", "Spare parts", "Garage labour", "Total"].map((h) => <th key={h} className="px-3 py-2 text-left">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r[k]} className="border-t"><td className="px-3 py-2 font-bold">{k === "bike" ? <button className="underline" onClick={() => setBikeFilter(r.bike || "")}>{r.bike}</button> : r.month}</td><td className="px-3 py-2">{r.jobs}</td><td className="px-3 py-2">{formatLKR(r.parts)}</td><td className="px-3 py-2">{formatLKR(r.labour)}</td><td className="px-3 py-2 font-bold">{formatLKR(r.parts + r.labour)}</td></tr>)}</tbody></table></div>);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(true)} className="rounded-lg bg-brand-red px-4 py-2.5 text-sm font-bold text-white">+ New garage job</button>
        <input className={inp + " max-w-xs"} placeholder="Filter by bike number" value={bikeFilter} onChange={(e) => setBikeFilter(e.target.value)} />
        {msg && <span className="text-sm font-semibold text-emerald-700">{msg}</span>}
      </div>
      {admin && rep && <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Jobs", String(rep.totals.jobs)], ["Spare parts", formatLKR(rep.totals.parts)], ["Garage labour", formatLKR(rep.totals.labour)], ["Total garage", formatLKR(rep.totals.parts + rep.totals.labour)]].map(([l, v]) =>
          <div key={l} className="rounded-2xl bg-white p-4"><p className="text-xs font-bold uppercase text-slate-500">{l}</p><p className="text-xl font-extrabold">{v}</p></div>)}</div>
        <div className="grid gap-4 lg:grid-cols-2"><div><h3 className="mb-2 text-sm font-extrabold uppercase text-slate-500">By month</h3><Table rows={rep.byMonth} k="month" /></div>
          <div><h3 className="mb-2 text-sm font-extrabold uppercase text-slate-500">By bike (click for repair history)</h3><Table rows={rep.byBike} k="bike" /></div></div></>}
      <h3 className="text-sm font-extrabold uppercase text-slate-500">Repair history {bikeFilter && `— ${bikeFilter.toUpperCase()}`}</h3>
      <div className="space-y-2">{shown.map((j) => { const used = (() => { try { return JSON.parse(j.parts_used || "[]") as { name: string; qty: number; price: number; total: number }[]; } catch { return []; } })(); return (
        <div key={j.id} className="rounded-2xl border bg-white p-3 text-sm">
          <div className="flex flex-wrap justify-between gap-2"><b><span className="rounded bg-yellow-300 px-1.5 text-xs">{j.bike}</span> {j.job_date}</b><span className="font-bold">{formatLKR((j.parts_cost_lkr || 0) + (j.labour_lkr || 0))}</span></div>
          <p className="text-slate-600">{j.work}{j.garage ? ` · ${j.garage}` : ""}</p>
          {used.length > 0 && <ul className="mt-1 text-xs text-slate-500">{used.map((u, k) => <li key={k}>{u.name} × {u.qty} @ {formatLKR(u.price)} = {formatLKR(u.total)}</li>)}</ul>}
          <p className="mt-1 text-xs text-slate-500">Parts {formatLKR(j.parts_cost_lkr || 0)} · Labour {formatLKR(j.labour_lkr || 0)}{j.created_by ? ` · by ${j.created_by}` : ""}</p></div>); })}
        {!shown.length && <p className="text-sm text-slate-400">No garage jobs yet</p>}</div>
      {open && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center" onClick={() => setOpen(false)}>
        <div className="max-h-[92vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-lg font-extrabold">New garage job</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="text-xs font-bold text-slate-600">Bike registration no.<input list="plates" className={inp + " uppercase"} value={f.bike} onChange={(e) => setF({ ...f, bike: e.target.value })} /><datalist id="plates">{plates.map((p) => <option key={p} value={p} />)}</datalist></label>
            <label className="text-xs font-bold text-slate-600">Job date<input type="date" className={inp} value={f.job_date} onChange={(e) => setF({ ...f, job_date: e.target.value })} /></label>
            <label className="text-xs font-bold text-slate-600">Odometer<input inputMode="numeric" className={inp} value={f.odometer} onChange={(e) => setF({ ...f, odometer: e.target.value.replace(/\D/g, "") })} /></label>
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Repair / maintenance description<input className={inp} value={f.work} onChange={(e) => setF({ ...f, work: e.target.value })} /></label>
            <label className="text-xs font-bold text-slate-600">Garage<input className={inp} value={f.garage} onChange={(e) => setF({ ...f, garage: e.target.value })} /></label>
          </div>
          <p className="text-xs font-bold uppercase text-slate-500">Spare parts used</p>
          {items.map((it, k) => { const p = parts.find((x) => x.id === it.part_id); return (
            <div key={k} className="grid grid-cols-[1fr_70px_100px_90px_30px] items-end gap-2 text-xs">
              <select className={inp} value={it.part_id} onChange={(e) => { const np = parts.find((x) => x.id === e.target.value); setItems(items.map((x, i) => i === k ? { ...x, part_id: e.target.value, price: np?.unit_cost_lkr ?? 0 } : x)); }}>
                <option value="">Select part…</option>{parts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.qty} in stock)</option>)}</select>
              <input inputMode="numeric" className={inp} value={it.qty} onChange={(e) => setItems(items.map((x, i) => i === k ? { ...x, qty: Number(e.target.value.replace(/\D/g, "")) || 0 } : x))} />
              <input inputMode="numeric" className={inp} value={it.price} onChange={(e) => setItems(items.map((x, i) => i === k ? { ...x, price: Number(e.target.value.replace(/\D/g, "")) || 0 } : x))} />
              <span className={`pb-3 font-bold ${p && it.qty > p.qty ? "text-brand-red" : ""}`}>{formatLKR(it.qty * it.price)}</span>
              <button onClick={() => setItems(items.filter((_, i) => i !== k))} className="pb-3 text-slate-400">✕</button></div>); })}
          <button onClick={() => setItems([...items, { part_id: "", qty: 1, price: 0 }])} className="rounded-lg border px-3 py-2 text-xs font-bold">+ Add part</button>
          <label className="block text-xs font-bold text-slate-600">Garage labour / working charge (Rs)<input inputMode="numeric" className={inp} value={f.labour} onChange={(e) => setF({ ...f, labour: e.target.value.replace(/\D/g, "") })} /></label>
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-sm"><div>Parts<br /><b>{formatLKR(partsCost)}</b></div><div>Labour<br /><b>{formatLKR(labour)}</b></div><div>Total<br /><b className="text-brand-red">{formatLKR(partsCost + labour)}</b></div></div>
          <p className="text-[11px] text-slate-500">Saving deducts the parts from spare-parts stock. Manage part names, prices and stock in the Spare parts tab.</p>
          <div className="flex justify-end gap-2"><button onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button><button onClick={save} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white">Save job</button></div>
        </div></div>}
    </div>
  );
}
