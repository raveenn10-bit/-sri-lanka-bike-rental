"use client";
import { useCallback, useEffect, useState } from "react";
import { formatLKR } from "@/lib/utils";
import { LateWaiveButton } from "./LateWaiveButton";

type R = { id: string; booking: string; plate: string; bike: string; customer: string; phone: string; pickup_at: string; return_at: string; actual_return_at: string | null; dropoff: string; total: number; paid: number; balance: number; late: boolean; waived: boolean };
type D = { date: string; today: string; due: R[]; overdue: R[]; returned: R[]; days: { day: string; n: number }[] };
const TZ = "Asia/Colombo";
const slToday = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);
const shift = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const name = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const time = (s: string) => new Date(s).toLocaleTimeString("en-LK", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const full = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

function Card({ r, kind, onOpen, admin, onChange }: { r: R; kind: "due" | "overdue" | "returned"; onOpen?: (id: string) => void; admin: boolean; onChange: () => void }) {
  const late = kind === "overdue" || (kind === "due" && r.late);
  const btn = "rounded-xl bg-brand-red px-3 py-2 text-xs font-extrabold text-white";
  return (
    <div className={`rounded-2xl border-l-4 bg-white p-3 shadow-sm ${late ? "border-brand-red" : kind === "returned" ? "border-emerald-500" : "border-amber-400"}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0"><span className="inline-block rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-base font-extrabold text-slate-900">{r.plate || "No number"}</span>
          <p className="mt-1 truncate text-sm font-bold">{r.customer}</p><p className="truncate text-xs text-slate-500">{r.bike} · {r.booking}</p></div>
        <div className="shrink-0 text-right"><p className={`text-base font-extrabold ${late ? "text-brand-red" : ""}`}>{kind === "overdue" ? full(r.return_at) : time(kind === "returned" ? r.actual_return_at! : r.return_at)}</p>
          <p className={`text-[11px] font-bold ${late ? "text-brand-red" : kind === "returned" ? "text-emerald-700" : "text-amber-700"}`}>{late ? "LATE" : kind === "returned" ? "Returned ✓" : "Due back"}</p></div>
      </div>
      <p className="mt-2 text-xs text-slate-500">Out since {full(r.pickup_at)}{r.dropoff ? ` · 📍 ${r.dropoff}` : ""}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs">
        <span>Bill <b>{formatLKR(r.total)}</b> · Paid <b className="text-emerald-700">{formatLKR(r.paid)}</b>{r.balance > 0 ? <> · Balance <b className="text-brand-red">{formatLKR(r.balance)}</b></> : <> · <b className="text-emerald-700">Paid in full ✓</b></>}</span>
        {kind !== "returned" && <span className="flex gap-2 print:hidden">{r.phone && <a href={`tel:${r.phone}`} className="rounded-xl border px-3 py-2 text-xs font-bold">📞 Call</a>}
          {onOpen ? <button onClick={() => onOpen(r.id)} className={btn}>↩️ Return</button> : <a href={`/pos?return=${r.id}`} className={btn}>↩️ Return in POS</a>}</span>}
      </div>
      {admin && (late || r.waived || kind === "returned") && <div className="mt-2"><LateWaiveButton id={r.id} waived={r.waived} onDone={onChange} /></div>}
    </div>
  );
}

export function ReturnsDue({ onOpen }: { onOpen?: (id: string) => void }) {
  const [admin, setAdmin] = useState(false);
  useEffect(() => { fetch("/api/admin/me").then((r) => (r.ok ? r.json() : null)).then((a) => setAdmin(a?.role === "admin")).catch(() => null); }, []);
  const [date, setDate] = useState(slToday); const [d, setD] = useState<D | null>(null); const [err, setErr] = useState("");
  const load = useCallback(() => { let live = true; setErr(""); setD(null);
    fetch(`/api/pos/returns?date=${date}`).then(async (r) => { const j = await r.json(); if (!live) return; r.ok ? setD(j) : setErr(j.error); }).catch(() => live && setErr("Could not load returns — check the connection"));
    return () => { live = false; }; }, [date]);
  useEffect(() => load(), [load]);
  const today = slToday();
  const label = date === today ? "Today" : date === shift(today, 1) ? "Tomorrow" : name(date, { weekday: "short", day: "numeric", month: "short" });
  const nav = "h-11 w-11 shrink-0 rounded-xl border bg-white text-xl font-bold";
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="text-base font-extrabold">↩️ Bikes coming back</h2><button onClick={load} className="rounded-lg border bg-white px-3 py-1.5 text-xs font-bold print:hidden">Refresh</button></div>
      <div className="flex items-center gap-2 print:hidden">
        <button aria-label="Previous day" onClick={() => setDate(shift(date, -1))} className={nav}>‹</button>
        <label className="relative flex h-11 min-w-0 flex-1 items-center justify-center rounded-xl border bg-white px-2 text-sm font-extrabold"><span className="truncate">📅 {label} · {name(date, { day: "numeric", month: "long", year: "numeric" })}</span>
          <input type="date" aria-label="Pick a date" value={date} onClick={(e) => { try { e.currentTarget.showPicker(); } catch {} }} onChange={(e) => e.target.value && setDate(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" /></label>
        <button aria-label="Next day" onClick={() => setDate(shift(date, 1))} className={nav}>›</button>
      </div>
      {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-brand-red">{err}</p>}
      {!d && !err && <div className="h-28 animate-pulse rounded-2xl bg-white" />}
      {d && <>
        <div className="flex gap-2 overflow-x-auto pb-1 print:hidden">{d.days.map((x) => <button key={x.day} onClick={() => setDate(x.day)} className={`w-16 shrink-0 rounded-xl border py-2 text-center ${x.day === date ? "border-brand-red bg-red-50" : "bg-white"}`}>
          <span className="block text-[11px] font-semibold text-slate-500">{x.day === today ? "Today" : name(x.day, { weekday: "short" })} {Number(x.day.slice(8))}</span><b className={`text-lg ${x.n ? "text-brand-red" : "text-slate-300"}`}>{x.n}</b></button>)}</div>
        {d.overdue.length > 0 && <div className="space-y-2"><h3 className="text-sm font-extrabold text-brand-red">⚠️ Overdue — not returned yet ({d.overdue.length})</h3><div className="grid gap-2 lg:grid-cols-2">{d.overdue.map((r) => <Card key={r.id} r={r} admin={admin} onChange={load} kind="overdue" onOpen={onOpen} />)}</div></div>}
        <div className="space-y-2"><h3 className="text-sm font-extrabold">{label}: due back ({d.due.length})</h3>
          {d.due.length ? <div className="grid gap-2 lg:grid-cols-2">{d.due.map((r) => <Card key={r.id} r={r} admin={admin} onChange={load} kind="due" onOpen={onOpen} />)}</div> : <p className="rounded-2xl bg-white p-4 text-center text-sm text-slate-400">No bikes waiting to come back on this day</p>}</div>
        {d.returned.length > 0 && <div className="space-y-2"><h3 className="text-sm font-extrabold text-emerald-700">Already returned ({d.returned.length})</h3><div className="grid gap-2 lg:grid-cols-2">{d.returned.map((r) => <Card key={r.id} r={r} admin={admin} onChange={load} kind="returned" />)}</div></div>}
      </>}
    </section>
  );
}
