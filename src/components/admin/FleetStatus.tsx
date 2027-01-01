"use client";
import { useCallback, useEffect, useState } from "react";

type R = { id: string; booking_number: string; customer_name: string; unit_plate: string; status: string; pickup_at: string; return_at: string };
type U = { plate: string; status: string };
type M = { id: string; name: string; image_url: string; total: number; free: number; out: R[]; booked: R[]; units: U[] };
const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
const Plate = ({ v }: { v: string }) => <span className="inline-block whitespace-nowrap rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-900">{v || "No number"}</span>;

/** Fleet at a glance: how many bikes of each model, which are out and with whom, which are booked, and which are in. */
export function FleetStatus() {
  const [d, setD] = useState<{ models: M[]; unassigned: U[]; admin: boolean; canAdd: boolean } | null>(null); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const [add, setAdd] = useState<M | null>(null); const [plate, setPlate] = useState(""); const [busy, setBusy] = useState(false); const [addErr, setAddErr] = useState("");
  const load = useCallback(async () => { setErr(""); try { const r = await fetch("/api/pos/fleet"); const j = await r.json(); if (r.ok) setD(j); else setErr(j.error); } catch { setErr("Could not load the fleet — check the connection"); } }, []);
  useEffect(() => { load(); const v = () => { if (document.visibilityState === "visible") load(); }; document.addEventListener("visibilitychange", v); return () => document.removeEventListener("visibilitychange", v); }, [load]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!add || !plate.trim()) return; setBusy(true); setAddErr("");
    const r = await fetch("/api/admin/data/bike_units", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plate_no: plate, model_id: add.id, status: "available" }) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setAddErr(j.error === "Duplicate record" ? "This number plate is already in the fleet" : j.error);
    setMsg(`${plate.toUpperCase()} added to ${add.name} ✓${j.total ? ` — total is now ${j.total}` : ""}`); setAdd(null); setPlate(""); load();
  }
  async function del(b: R) {
    if (!confirm(`Delete booking ${b.booking_number} (${b.customer_name})? Its payment records are deleted too. This cannot be undone.`)) return;
    const r = await fetch(`/api/admin/bookings?id=${b.id}`, { method: "DELETE" }); const j = await r.json(); setMsg(r.ok ? `${b.booking_number} deleted ✓ — the bike is free again` : j.error); load();
  }
  if (!d) return <p className={`mb-4 rounded-2xl bg-white p-4 text-sm ${err ? "font-bold text-brand-red" : "text-slate-400"}`}>{err || "Loading fleet…"}</p>;
  const shown = d.models.filter((m) => m.total || m.out.length || m.booked.length || m.units.length), none = d.models.filter((m) => !shown.includes(m));
  const sum = (f: (m: M) => number) => d.models.reduce((a, m) => a + f(m), 0);
  return (
    <section className="mb-5 space-y-3">
      <div className="flex items-center justify-between"><h2 className="text-base font-extrabold">🛵 Fleet now</h2><button onClick={load} className="rounded-lg border bg-white px-3 py-2 text-xs font-bold">Refresh</button></div>
      <div className="grid grid-cols-4 gap-2 text-center">{([["Total", sum((m) => m.total), ""], ["Out", sum((m) => m.out.length), "text-brand-red"], ["Booked", sum((m) => m.booked.length), "text-blue-700"], ["Free", sum((m) => m.free), "text-emerald-700"]] as const).map(([l, v, c]) =>
        <div key={l} className="rounded-2xl bg-white p-3 shadow-sm"><p className="text-[11px] font-bold uppercase text-slate-500">{l}</p><p className={`text-2xl font-extrabold ${c}`}>{v}</p></div>)}</div>
      {(msg || err) && <p role="status" className={`rounded-xl p-3 text-sm font-bold ${/✓/.test(msg) && !err ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-brand-red"}`}>{err || msg}</p>}
      <div className="grid gap-3 lg:grid-cols-2">{shown.map((m) => { const inn = m.units.filter((u) => u.status === "in"), off = m.units.filter((u) => u.status === "maintenance" || u.status === "blocked"); return (
        <div key={m.id} className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2"><div><p className="text-base font-extrabold">{m.name}</p><p className="text-sm text-slate-600"><b>{m.total}</b> total · <b className="text-brand-red">{m.out.length}</b> out · <b className="text-blue-700">{m.booked.length}</b> booked</p></div>
            <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-extrabold ${m.free ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-brand-red"}`}>{m.free} free now</span></div>
          {m.out.length > m.total && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-bold text-amber-800">More bikes are out than the total. Tap Edit on this bike in the list below and enter how many are in the shop now.</p>}
          <div className="mt-2 divide-y">
            {m.out.map((r) => <div key={r.id} className="flex items-center justify-between gap-2 py-2 text-sm"><div className="min-w-0"><Plate v={r.unit_plate} /> <span className="font-semibold">{r.customer_name}</span></div><span className="shrink-0 text-xs font-bold text-brand-red">Out · back {when(r.return_at)}</span></div>)}
            {m.booked.map((r) => <div key={r.id} className="flex items-center justify-between gap-2 py-2 text-sm"><div className="min-w-0"><p className="truncate font-semibold">{r.customer_name}</p><p className="text-xs text-blue-700">Booked {when(r.pickup_at)} → {when(r.return_at)} · {r.booking_number}</p></div>
              {d.admin && <button onClick={() => del(r)} className="shrink-0 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-brand-red">🗑 Delete</button>}</div>)}
            {inn.length > 0 && <div className="flex flex-wrap items-center gap-1.5 py-2"><span className="text-xs font-bold text-emerald-700">In (here):</span>{inn.map((u) => <Plate key={u.plate} v={u.plate} />)}</div>}
            {off.length > 0 && <div className="flex flex-wrap items-center gap-1.5 py-2"><span className="text-xs font-bold text-slate-500">Workshop / blocked:</span>{off.map((u) => <Plate key={u.plate} v={u.plate} />)}</div>}
          </div>
          {d.canAdd && <button onClick={() => { setAdd(m); setPlate(""); setAddErr(""); setMsg(""); }} className="mt-2 w-full rounded-xl border-2 border-dashed py-2.5 text-sm font-bold text-slate-600">+ Add a {m.name}</button>}
        </div>); })}</div>
      {d.unassigned.length > 0 && <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-amber-50 p-3 text-sm"><b className="text-amber-900">Number plates without a model:</b>{d.unassigned.map((u) => <Plate key={u.plate} v={u.plate} />)}<span className="text-xs text-amber-900">Choose the model in the Number plates tab.</span></div>}
      {none.length > 0 && d.canAdd && <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 text-sm"><span className="text-slate-500">No bikes yet:</span>{none.map((m) => <button key={m.id} onClick={() => { setAdd(m); setPlate(""); setAddErr(""); setMsg(""); }} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold">+ {m.name}</button>)}</div>}
      {add && <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-3" onClick={() => setAdd(null)}><form onSubmit={save} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),20px)] sm:rounded-2xl">
        <h3 className="text-lg font-extrabold">Add a {add.name}</h3>
        <label className="block text-xs font-bold text-slate-600">Number plate<input autoFocus className="mt-1 w-full rounded-xl border px-3 py-3 font-mono text-lg font-bold uppercase" placeholder="BFC 1234" value={plate} onChange={(e) => setPlate(e.target.value)} /></label>
        <p className="text-xs text-slate-500">The total is now {add.total}. It goes up by itself when you add more number plates than that.</p>
        {addErr && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-bold text-brand-red">{addErr}</p>}
        <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setAdd(null)} className="rounded-xl border py-3 text-sm font-bold">Cancel</button><button disabled={busy || !plate.trim()} className="rounded-xl bg-brand-red py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Add bike"}</button></div>
      </form></div>}
    </section>
  );
}
