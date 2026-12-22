"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatLKR } from "@/lib/utils";

type Part = { id: string; name: string; keywords: string | null; unit_cost_lkr: number | null; qty: number; reorder_level: number | null };
type Line = { line: string; part_id: string; name: string; qty: number; unit_cost: number; total: number; at: string; by: string };
type Job = { id: string; job_date: string; bike: string; odometer: number | null; work: string | null; garage: string | null; parts_cost_lkr: number; labour_lkr: number; status: string; lines: Line[]; created_by: string | null; completed_at: string | null };
type Plate = { plate: string; inFleet: boolean };
type Report = { month: string; totals: { parts: number; labour: number; total: number; jobs: number }; vehicles: { plate: string; jobs: number; open: number; partsCost: number; labour: number; total: number; parts: { name: string; qty: number; cost: number }[] }[] };

const api = async (body?: Record<string, unknown>, q = "") => {
  const r = await fetch(`/api/workshop${q}`, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const d = await r.json(); if (!r.ok) throw new Error(d.error || "Failed"); return d;
};
const today = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);
const norm = (p: string) => { const s = p.toUpperCase().replace(/[^A-Z0-9]/g, ""); const m = s.match(/^([A-Z]{1,3})(\d{1,4})$/); return m ? `${m[1]} ${m[2]}` : p.toUpperCase().trim(); };
const inp = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base sm:text-sm";
const lbl = "text-xs font-bold text-slate-500";

/** Internal workshop: repair jobs per vehicle, spare parts stock (at cost), month-end cost per vehicle. */
export function Workshop() {
  const [tab, setTab] = useState<"jobs" | "parts" | "report">("jobs");
  const [parts, setParts] = useState<Part[]>([]); const [msg, setMsg] = useState("");
  const loadParts = useCallback(() => api(undefined, "?view=parts").then((d) => setParts(d.parts)).catch((e) => setMsg(e.message)), []);
  useEffect(() => { loadParts(); }, [loadParts]);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 text-sm font-bold shadow-sm">
        {([["jobs", "🔧 Repair jobs"], ["parts", "📦 Parts stock"], ["report", "📊 Monthly cost"]] as const).map(([k, l]) =>
          <button key={k} onClick={() => setTab(k)} className={`rounded-xl py-2.5 ${tab === k ? "bg-amber-500 text-white shadow" : "text-slate-500"}`}>{l}</button>)}
      </div>
      {msg && <p className="rounded-xl bg-red-50 p-3 text-sm font-bold text-brand-red">{msg}</p>}
      {tab === "jobs" && <Jobs parts={parts} reloadParts={loadParts} />}
      {tab === "parts" && <Stock parts={parts} reload={loadParts} />}
      {tab === "report" && <MonthReport />}
    </div>
  );
}

function Jobs({ parts, reloadParts }: { parts: Part[]; reloadParts: () => void }) {
  const [status, setStatus] = useState<"open" | "done">("open");
  const [jobs, setJobs] = useState<Job[]>([]); const [plates, setPlates] = useState<Plate[]>([]);
  const [sel, setSel] = useState<string | null>(null); const [creating, setCreating] = useState(false); const [msg, setMsg] = useState("");
  const load = useCallback(() => api(undefined, `?view=jobs&status=${status}`).then((d) => setJobs(d.jobs)).catch((e) => setMsg(e.message)), [status]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api(undefined, "?view=plates").then((d) => setPlates(d.plates)).catch(() => null); }, [creating]);
  const job = jobs.find((j) => j.id === sel) || null;
  return (
    <div className="grid gap-3 lg:grid-cols-[1fr_440px]">
      <section className="space-y-2">
        <button onClick={() => setCreating(true)} className="w-full rounded-2xl bg-amber-500 py-3.5 text-base font-extrabold text-white shadow">+ New repair job</button>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-white p-1 text-sm font-bold">{(["open", "done"] as const).map((s) =>
          <button key={s} onClick={() => { setStatus(s); setSel(null); }} className={`rounded-lg py-2 ${status === s ? "bg-slate-900 text-white" : "text-slate-500"}`}>{s === "open" ? "Open jobs" : "Completed"}</button>)}</div>
        {msg && <p className="text-sm font-bold text-brand-red">{msg}</p>}
        {jobs.map((j) => (
          <button key={j.id} onClick={() => setSel(j.id)} className={`w-full rounded-2xl border-2 bg-white p-3 text-left ${sel === j.id ? "border-amber-500" : "border-transparent"}`}>
            <div className="flex items-center justify-between gap-2"><span className="rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-xs font-extrabold">{j.bike}</span>
              <b>{formatLKR((j.parts_cost_lkr || 0) + (j.labour_lkr || 0))}</b></div>
            <p className="mt-1 truncate text-sm font-semibold">{j.work || "Repair / service"}</p>
            <p className="text-xs text-slate-500">{j.job_date} · {j.lines.length} part line(s) · Parts {formatLKR(j.parts_cost_lkr || 0)} · Garage {formatLKR(j.labour_lkr || 0)}</p>
          </button>))}
        {!jobs.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400">{status === "open" ? "No open repair jobs" : "No completed jobs yet"}</p>}
      </section>
      <aside className="lg:sticky lg:top-20 lg:self-start">
        {job ? <JobPanel key={job.id + job.lines.length + job.labour_lkr + job.status} job={job} parts={parts} onChange={() => { load(); reloadParts(); }} />
          : <div className="rounded-2xl border-2 border-dashed bg-white p-6 text-center text-sm text-slate-400">Select a job to add parts and the garage fee</div>}
      </aside>
      {creating && <NewJob plates={plates} onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); setStatus("open"); load().then(() => setSel(id)); }} />}
    </div>
  );
}

function NewJob({ plates, onClose, onSaved }: { plates: Plate[]; onClose: () => void; onSaved: (id: string) => void }) {
  const [f, setF] = useState({ plate: "", work: "", odometer: "", garage: "", job_date: today(), labour: "" });
  const [addFleet, setAddFleet] = useState(false); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const p = norm(f.plate);
  const matches = plates.filter((x) => f.plate && x.plate.replace(/\s/g, "").includes(p.replace(/\s/g, ""))).slice(0, 6);
  const known = plates.some((x) => x.plate === p);
  async function save() {
    setBusy(true); setMsg("");
    try { const d = await api({ action: "job_create", ...f, plate: p, add_to_fleet: !known || addFleet ? "1" : "" }); onSaved(d.id); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-3" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-extrabold">New repair job</h2>
        <label className={lbl}>Vehicle registration number *<input className={inp + " font-mono uppercase"} placeholder="BFU 6238" value={f.plate} onChange={(e) => setF({ ...f, plate: e.target.value })} /></label>
        {matches.length > 0 && !known && <div className="flex flex-wrap gap-1.5">{matches.map((m) => <button key={m.plate} type="button" onClick={() => setF({ ...f, plate: m.plate })} className="rounded-md border border-yellow-500 bg-yellow-100 px-2 py-1 font-mono text-xs font-bold">{m.plate}</button>)}</div>}
        {f.plate.length >= 3 && (known ? <p className="text-xs font-bold text-emerald-700">✓ {p} is in the fleet</p>
          : <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-2 text-xs font-bold text-amber-900"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={addFleet} onChange={(e) => setAddFleet(e.target.checked)} />{p} is not in the fleet list yet — confirm the number is correct and add it</label>)}
        <label className={lbl}>Repair / service description<input className={inp} placeholder="e.g. Brake pads, oil change" value={f.work} onChange={(e) => setF({ ...f, work: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label className={lbl}>Date<input type="date" className={inp} value={f.job_date} onChange={(e) => setF({ ...f, job_date: e.target.value })} /></label>
          <label className={lbl}>Odometer (km)<input inputMode="numeric" className={inp} value={f.odometer} onChange={(e) => setF({ ...f, odometer: e.target.value.replace(/\D/g, "") })} /></label>
          <label className={lbl}>Garage name<input className={inp} value={f.garage} onChange={(e) => setF({ ...f, garage: e.target.value })} /></label>
          <label className={lbl}>Garage / labour fee (can add later)<input inputMode="numeric" className={inp} value={f.labour} onChange={(e) => setF({ ...f, labour: e.target.value.replace(/\D/g, "") })} /></label>
        </div>
        {msg && <p className="text-sm font-bold text-brand-red">{msg}</p>}
        <div className="grid grid-cols-2 gap-2"><button onClick={onClose} className="rounded-xl border py-3 font-bold">Cancel</button>
          <button disabled={busy || f.plate.length < 3 || (!known && !addFleet)} onClick={save} className="rounded-xl bg-amber-500 py-3 font-extrabold text-white disabled:opacity-40">{busy ? "Saving…" : "Open job"}</button></div>
      </div>
    </div>
  );
}

function JobPanel({ job, parts, onChange }: { job: Job; parts: Part[]; onChange: () => void }) {
  const open = job.status !== "done";
  const [q, setQ] = useState(""); const [pick, setPick] = useState<Part | null>(null); const [qty, setQty] = useState("1");
  const [f, setF] = useState({ work: job.work || "", garage: job.garage || "", odometer: job.odometer?.toString() || "", labour: String(job.labour_lkr || "") });
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const hits = useMemo(() => { const t = q.trim().toLowerCase(); if (!t) return []; return parts.filter((p) => `${p.name} ${p.keywords || ""}`.toLowerCase().split(/[\s,]+/).some((w) => w.startsWith(t)) || p.name.toLowerCase().includes(t)).slice(0, 8); }, [q, parts]);
  const run = async (body: Record<string, unknown>, ok: string) => { setBusy(true); setMsg(""); try { await api({ job_id: job.id, ...body }); setMsg(ok); onChange(); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); } };
  const dirty = f.work !== (job.work || "") || f.garage !== (job.garage || "") || f.odometer !== (job.odometer?.toString() || "") || f.labour !== String(job.labour_lkr || "");
  const labour = Number(f.labour) || 0;
  return (
    <div className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between"><span className="rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-sm font-extrabold">{job.bike}</span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${open ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>{open ? "OPEN" : "COMPLETED"}</span></div>
      <p className="text-xs text-slate-500">{job.job_date}{job.created_by ? ` · opened by ${job.created_by}` : ""}{job.completed_at ? ` · completed ${job.completed_at.slice(0, 10)}` : ""}</p>

      <div className="grid grid-cols-2 gap-2">
        <label className={`${lbl} col-span-2`}>Description<input disabled={!open} className={inp} value={f.work} onChange={(e) => setF({ ...f, work: e.target.value })} /></label>
        <label className={lbl}>Garage<input disabled={!open} className={inp} value={f.garage} onChange={(e) => setF({ ...f, garage: e.target.value })} /></label>
        <label className={lbl}>Odometer<input disabled={!open} inputMode="numeric" className={inp} value={f.odometer} onChange={(e) => setF({ ...f, odometer: e.target.value.replace(/\D/g, "") })} /></label>
      </div>

      <div className="rounded-xl border p-3">
        <p className="text-xs font-extrabold uppercase text-slate-500">Spare parts used</p>
        {job.lines.length ? <ul className="mt-2 divide-y text-sm">{job.lines.map((l) => (
          <li key={l.line} className="flex items-center justify-between gap-2 py-1.5"><span className="min-w-0"><b>{l.name}</b> × {l.qty}<span className="block text-xs text-slate-500">@ {formatLKR(l.unit_cost)}</span></span>
            <span className="flex shrink-0 items-center gap-2"><b>{formatLKR(l.total)}</b>{open && <button disabled={busy} onClick={() => confirm(`Remove ${l.name} × ${l.qty}? It goes back to stock.`) && run({ action: "job_remove_part", line: l.line }, "Removed — returned to stock")} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-500">✕</button>}</span></li>))}</ul>
          : <p className="mt-1 text-xs text-slate-400">No parts added yet</p>}
        {open && <div className="mt-3 space-y-2">
          <input className={inp} placeholder="🔍 Type a part name or keyword…" value={pick ? pick.name : q} onChange={(e) => { setPick(null); setQ(e.target.value); }} />
          {!pick && hits.length > 0 && <div className="max-h-56 overflow-y-auto rounded-xl border">{hits.map((p) => (
            <button key={p.id} type="button" disabled={p.qty <= 0} onClick={() => { setPick(p); setQty("1"); }} className="flex w-full items-center justify-between gap-2 border-b px-3 py-2 text-left text-sm last:border-0 disabled:opacity-40">
              <span className="min-w-0"><b>{p.name}</b><span className="block truncate text-[11px] text-slate-400">{p.keywords}</span></span>
              <span className="shrink-0 text-right text-xs"><b>{formatLKR(p.unit_cost_lkr || 0)}</b><span className={`block ${p.qty <= (p.reorder_level ?? 2) ? "text-brand-red" : "text-slate-500"}`}>{p.qty} in stock</span></span></button>))}</div>}
          {q && !pick && !hits.length && <p className="text-xs text-slate-400">No matching part — add it in 📦 Parts stock first</p>}
          {pick && <div className="flex items-end gap-2">
            <label className={`${lbl} w-24`}>Qty<input inputMode="numeric" className={inp} value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} /></label>
            <p className="flex-1 pb-3 text-sm">= <b>{formatLKR((Number(qty) || 0) * (pick.unit_cost_lkr || 0))}</b> <span className="text-xs text-slate-400">({pick.qty} in stock)</span></p>
            <button disabled={busy || !Number(qty) || Number(qty) > pick.qty} onClick={() => run({ action: "job_add_part", part_id: pick.id, qty }, `${pick.name} × ${qty} added`).then(() => { setPick(null); setQ(""); })} className="mb-0.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-white disabled:opacity-40">Add</button>
          </div>}
        </div>}
      </div>

      <label className={lbl}>Garage / labour fee (Rs)<input disabled={!open} inputMode="numeric" className={inp + " text-lg font-bold"} value={f.labour} onChange={(e) => setF({ ...f, labour: e.target.value.replace(/\D/g, "") })} /></label>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-900 p-3 text-center text-white">
        <div><p className="text-[10px] uppercase text-slate-400">Parts</p><p className="font-extrabold">{formatLKR(job.parts_cost_lkr || 0)}</p></div>
        <div><p className="text-[10px] uppercase text-slate-400">Garage</p><p className="font-extrabold">{formatLKR(labour)}</p></div>
        <div><p className="text-[10px] uppercase text-slate-400">Total</p><p className="font-extrabold text-amber-300">{formatLKR((job.parts_cost_lkr || 0) + labour)}</p></div>
      </div>
      {msg && <p className="text-sm font-bold text-emerald-700">{msg}</p>}
      {open ? <div className="grid grid-cols-2 gap-2">
        <button disabled={busy || !dirty} onClick={() => run({ action: "job_update", ...f }, "Saved ✓")} className="rounded-xl border py-3 text-sm font-bold disabled:opacity-40">Save changes</button>
        <button disabled={busy} onClick={async () => {
          if (!confirm("Mark this repair job as completed? It can't be changed afterwards (Admin can reopen).")) return;
          if (dirty) { try { await api({ job_id: job.id, action: "job_update", ...f }); } catch (e) { return setMsg((e as Error).message); } }
          await run({ action: "job_complete", labour: f.labour }, "Job completed ✓");
        }} className="rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white">✓ Mark completed</button>
      </div> : <button onClick={() => run({ action: "job_reopen" }, "Reopened")} className="w-full rounded-xl border py-3 text-sm font-bold">Reopen (Admin only)</button>}
    </div>
  );
}

function Stock({ parts, reload }: { parts: Part[]; reload: () => void }) {
  const [q, setQ] = useState(""); const [form, setForm] = useState<{ id?: string; name: string; keywords: string; unit_cost: string; qty: string } | null>(null);
  const [stockIn, setStockIn] = useState<{ part: Part; qty: string; unit_cost: string } | null>(null);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const list = parts.filter((p) => !q || `${p.name} ${p.keywords || ""}`.toLowerCase().includes(q.toLowerCase()));
  const value = parts.reduce((a, p) => a + p.qty * (p.unit_cost_lkr || 0), 0);
  const run = async (body: Record<string, unknown>, ok: string) => { setBusy(true); setMsg(""); try { await api(body); setMsg(ok); setForm(null); setStockIn(null); reload(); } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); } };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setForm({ name: "", keywords: "", unit_cost: "", qty: "" })} className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-white">+ Add new part</button>
        <input className={inp + " mt-0 flex-1 bg-white"} placeholder="🔍 Search parts or keywords" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <p className="text-xs text-slate-500">{parts.length} parts · stock value at cost {formatLKR(value)}</p>
      {msg && <p className="text-sm font-bold text-emerald-700">{msg}</p>}
      <div className="grid gap-2 sm:grid-cols-2">{list.map((p) => (
        <div key={p.id} className="rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-extrabold">{p.name}</p><p className="truncate text-xs text-slate-400">{p.keywords || "no keywords"}</p></div>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-extrabold ${p.qty <= (p.reorder_level ?? 2) ? "bg-red-100 text-brand-red" : "bg-emerald-100 text-emerald-700"}`}>{p.qty} in stock</span></div>
          <p className="mt-1 text-sm">Unit cost <b>{formatLKR(p.unit_cost_lkr || 0)}</b></p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs font-bold">
            <button onClick={() => setStockIn({ part: p, qty: "", unit_cost: String(p.unit_cost_lkr || "") })} className="rounded-lg bg-amber-50 py-2 text-amber-700">+ Stock in</button>
            <button onClick={() => setForm({ id: p.id, name: p.name, keywords: p.keywords || "", unit_cost: String(p.unit_cost_lkr || ""), qty: "" })} className="rounded-lg bg-slate-100 py-2">Edit</button></div>
        </div>))}
        {!list.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400 sm:col-span-2">No parts yet — add the parts you buy for the bikes</p>}</div>

      {(form || stockIn) && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-3" onClick={() => { setForm(null); setStockIn(null); }}>
        <div className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
          {form && <>
            <h2 className="text-lg font-extrabold">{form.id ? "Edit part" : "Add new part"}</h2>
            <label className={lbl}>Part name *<input className={inp} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className={lbl}>Search keywords / tags<input className={inp} placeholder="e.g. brake, pad, dio, front" value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} /></label>
            <div className="grid grid-cols-2 gap-2">
              <label className={lbl}>Unit cost price (Rs)<input inputMode="numeric" className={inp} value={form.unit_cost} onChange={(e) => setForm({ ...form, unit_cost: e.target.value.replace(/\D/g, "") })} /></label>
              {!form.id && <label className={lbl}>Quantity bought<input inputMode="numeric" className={inp} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value.replace(/\D/g, "") })} /></label>}
            </div>
            <button disabled={busy || form.name.trim().length < 2} onClick={() => run(form.id ? { action: "part_update", ...form } : { action: "part_create", ...form }, form.id ? "Part updated ✓" : "Part added ✓")} className="w-full rounded-xl bg-amber-500 py-3 font-extrabold text-white disabled:opacity-40">Save</button>
          </>}
          {stockIn && <>
            <h2 className="text-lg font-extrabold">Stock in — {stockIn.part.name}</h2>
            <p className="text-xs text-slate-500">Now {stockIn.part.qty} in stock</p>
            <div className="grid grid-cols-2 gap-2">
              <label className={lbl}>Quantity bought *<input inputMode="numeric" className={inp} value={stockIn.qty} onChange={(e) => setStockIn({ ...stockIn, qty: e.target.value.replace(/\D/g, "") })} /></label>
              <label className={lbl}>Unit cost price (Rs)<input inputMode="numeric" className={inp} value={stockIn.unit_cost} onChange={(e) => setStockIn({ ...stockIn, unit_cost: e.target.value.replace(/\D/g, "") })} /></label>
            </div>
            <button disabled={busy || !Number(stockIn.qty)} onClick={() => run({ action: "stock_in", id: stockIn.part.id, qty: stockIn.qty, unit_cost: stockIn.unit_cost }, `${stockIn.qty} added to stock ✓`)} className="w-full rounded-xl bg-amber-500 py-3 font-extrabold text-white disabled:opacity-40">Add to stock</button>
          </>}
        </div></div>}
    </div>
  );
}

function MonthReport() {
  const [month, setMonth] = useState(today().slice(0, 7)); const [d, setD] = useState<Report | null>(null); const [msg, setMsg] = useState("");
  useEffect(() => { setD(null); api(undefined, `?view=report&month=${month}`).then(setD).catch((e) => setMsg(e.message)); }, [month]);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 print:hidden"><input type="month" className={inp + " mt-0 w-auto bg-white font-bold"} value={month} max={today().slice(0, 7)} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        <button onClick={() => window.print()} className="ml-auto rounded-xl border bg-white px-3 py-2.5 text-sm font-bold">🖨 Print</button></div>
      {msg && <p className="text-sm font-bold text-brand-red">{msg}</p>}
      {!d ? <p className="text-slate-400">Loading…</p> : <>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Vehicles", String(d.vehicles.length)], ["Spare parts", formatLKR(d.totals.parts)], ["Garage / labour", formatLKR(d.totals.labour)], ["Total maintenance", formatLKR(d.totals.total)]].map(([l, v], i) =>
          <div key={l} className={`rounded-2xl p-4 shadow-sm ${i === 3 ? "bg-amber-500 text-white" : "bg-white"}`}><p className={`text-[11px] font-bold uppercase ${i === 3 ? "text-amber-100" : "text-slate-400"}`}>{l}</p><p className="text-xl font-extrabold">{v}</p></div>)}</div>
        {d.vehicles.map((v) => (
          <div key={v.plate} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2"><span className="rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-sm font-extrabold">{v.plate}</span>
              <p className="text-xs text-slate-500">{v.jobs} job(s){v.open ? ` · ${v.open} still open` : ""}</p></div>
            <p className="mt-3 text-xs font-extrabold uppercase text-slate-500">1. Spare parts used</p>
            {v.parts.length ? <ul className="mt-1 divide-y text-sm">{v.parts.map((p) => <li key={p.name} className="flex justify-between py-1"><span>{p.name}{p.qty ? ` × ${p.qty}` : ""}</span><span>{formatLKR(p.cost)}</span></li>)}</ul> : <p className="text-xs text-slate-400">None</p>}
            <div className="mt-2 grid grid-cols-3 gap-2 border-t pt-2 text-sm">
              <div><p className="text-[10px] font-bold uppercase text-slate-400">Parts cost</p><b>{formatLKR(v.partsCost)}</b></div>
              <div><p className="text-[10px] font-bold uppercase text-slate-400">2. Garage / labour</p><b>{formatLKR(v.labour)}</b></div>
              <div><p className="text-[10px] font-bold uppercase text-slate-400">3. Total</p><b className="text-amber-600">{formatLKR(v.total)}</b></div>
            </div>
          </div>))}
        {!d.vehicles.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400">No repair jobs in this month</p>}
      </>}
    </div>
  );
}
