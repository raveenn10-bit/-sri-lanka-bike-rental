"use client";
import { useEffect, useState } from "react";
import type { Cost, Income, LedgerDay } from "@/lib/ledger";

type Ret = { plate: string; bike: string; customer: string; booking: string; at: string; total: number; paid: number; balance: number; status: string; rating: number | null };
type Data = { date: string; weekStart: string; weekEnd: string; today: LedgerDay; week: Omit<LedgerDay, "date" | "parts_sales">; days: LedgerDay[]; sales: Income[]; costs: Cost[]; pending: Cost[]; returns: Ret[] };

const slToday = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);
const rs = (n: number) => `Rs ${Math.round(n || 0).toLocaleString("en-LK")}`;
const time = (s: string) => new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z").toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit" });
const dayName = (d: string, long = false) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: long ? "long" : "short", day: "numeric", month: "short", timeZone: "UTC" });
const shift = (d: string, n: number) => new Date(new Date(d + "T00:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);
const KIND: Record<string, string> = { "Advance (rental start)": "bg-blue-100 text-blue-700", "Final payment (return)": "bg-emerald-100 text-emerald-700", "Part payment / extension": "bg-amber-100 text-amber-700" };

function Plate({ v }: { v: string }) {
  return <span className="inline-block rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-xs font-extrabold tracking-wide text-slate-900">{v || "No number"}</span>;
}
function Stat({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className={`truncate text-sm font-extrabold ${tone}`}>{rs(value)}</p></div>;
}

export function FinanceView() {
  const today = slToday();
  const [date, setDate] = useState(today); const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState("");
  const [tab, setTab] = useState<"sales" | "returns" | "week">("sales");
  useEffect(() => { let live = true; setD(null); setErr(""); fetch(`/api/admin/finance?date=${date}`).then(async (r) => { const j = await r.json(); if (!live) return; r.ok ? setD(j) : setErr(j.error); }).catch(() => live && setErr("Could not load — check the connection")); return () => { live = false; }; }, [date]);
  const isToday = date === today;
  const maxDay = d ? Math.max(1, ...d.days.map((x) => x.income)) : 1;

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      {/* Date bar */}
      <div className="flex items-center gap-2 print:hidden">
        <button aria-label="Previous day" onClick={() => setDate(shift(date, -1))} className="h-11 w-11 shrink-0 rounded-xl border bg-white text-xl font-bold active:scale-95">‹</button>
        <label className="relative flex h-11 min-w-0 flex-1 items-center justify-center rounded-xl border bg-white px-2 text-sm font-extrabold">
          <span className="truncate">{isToday ? "Today · " : ""}{dayName(date, true)}</span>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} className="absolute inset-0 opacity-0" aria-label="Pick a date" />
        </label>
        <button aria-label="Next day" disabled={isToday} onClick={() => setDate(shift(date, 1))} className="h-11 w-11 shrink-0 rounded-xl border bg-white text-xl font-bold active:scale-95 disabled:opacity-30">›</button>
        {!isToday && <button onClick={() => setDate(today)} className="h-11 shrink-0 rounded-xl bg-slate-900 px-3 text-sm font-bold text-white">Today</button>}
      </div>

      {err && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-brand-red">{err}</p>}
      {!d && !err && <div className="space-y-3">{[0, 1, 2].map((k) => <div key={k} className="h-28 animate-pulse rounded-2xl bg-white" />)}</div>}

      {d && <>
        {/* Day total */}
        <section className="rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-800 p-5 text-white shadow-lg">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">{isToday ? "Today's income" : `Income · ${dayName(d.date)}`}</p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">{rs(d.today.income)}</p>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/10 p-3 text-center">
            <div><p className="text-[10px] uppercase text-emerald-100">Rentals</p><p className="text-sm font-extrabold">{rs(d.today.rentals)}</p></div>
            <div><p className="text-[10px] uppercase text-emerald-100">Workshop</p><p className="text-sm font-extrabold">−{rs(d.today.parts + d.today.garage)}</p></div>
            <div><p className="text-[10px] uppercase text-emerald-100">Expenses</p><p className="text-sm font-extrabold">−{rs(d.today.expenses)}</p></div>
          </div>
          <p className="mt-3 text-right text-sm">Net <b className="text-lg">{rs(d.today.net)}</b> · {d.sales.length} sales · {d.returns.length} returns</p>
        </section>

        {/* Week total */}
        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">This week</p>
            <p className="text-[11px] font-semibold text-slate-400">{dayName(d.weekStart)} – {dayName(d.weekEnd)}</p>
          </div>
          <p className="mt-1 text-3xl font-extrabold text-slate-900">{rs(d.week.income)}</p>
          <div className="mt-3 grid grid-cols-3 gap-3 border-t pt-3"><Stat label="Rentals" value={d.week.rentals} /><Stat label="Costs" value={d.week.cost} tone="text-brand-red" /><Stat label="Net" value={d.week.net} tone="text-emerald-700" /></div>
        </section>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white p-1 shadow-sm print:hidden">
          {([["sales", `Sales (${d.sales.length})`], ["returns", `Returns (${d.returns.length})`], ["week", "Week"]] as const).map(([k, l]) =>
            <button key={k} onClick={() => setTab(k)} className={`rounded-xl py-2.5 text-sm font-bold ${tab === k ? "bg-brand-red text-white shadow" : "text-slate-500"}`}>{l}</button>)}
        </div>

        {tab === "sales" && <section className="space-y-2">
          {!d.sales.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400">No sales on this day</p>}
          {d.sales.map((s, k) => (
            <div key={k} className="flex gap-3 rounded-2xl bg-white p-3 shadow-sm">
              <div className="w-14 shrink-0 pt-0.5 text-center"><p className="text-sm font-extrabold text-slate-900">{time(s.at)}</p><p className="text-[10px] text-slate-400">#{k + 1}</p></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">{s.type === "Rental" ? <Plate v={s.plate} /> : <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-bold text-white">PARTS</span>}
                    <p className="mt-1 truncate text-sm font-bold text-slate-900">{s.customer}</p></div>
                  <p className="shrink-0 text-base font-extrabold text-emerald-700">{rs(s.amount)}</p>
                </div>
                <p className="mt-1 truncate text-xs text-slate-500">{s.bike}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {s.type === "Rental" && <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${KIND[s.kind] || "bg-slate-100 text-slate-600"}`}>{s.kind}</span>}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600">{s.method || "cash"}</span>
                </div>
              </div>
            </div>))}
          {d.sales.length > 0 && <div className="flex justify-between rounded-2xl bg-slate-900 p-4 text-white"><span className="font-bold">Total · {d.sales.length} sales</span><span className="text-lg font-extrabold">{rs(d.today.income)}</span></div>}
          {d.costs.length > 0 && <div className="rounded-2xl bg-white p-3 shadow-sm"><p className="mb-1 flex justify-between text-xs font-bold uppercase text-slate-400"><span>Expenses — parts, garage & other</span><span>−{rs(d.today.cost)}</span></p>
            {d.costs.map((e, k) => <div key={k} className="flex items-start justify-between gap-3 border-t py-2 text-sm"><span className="min-w-0">{e.plate && <><Plate v={e.plate} />{" "}</>}<b>{e.type === "Garage" ? "Garage / labour" : e.type}</b> · {e.what}</span><b className="shrink-0 text-brand-red">−{rs(e.amount)}</b></div>)}</div>}
          {d.pending.length > 0 && <p className="rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-800">{d.pending.length} expense(s) worth {rs(d.pending.reduce((a, x) => a + x.amount, 0))} are not approved yet, so they are not counted. Approve them in the Expenses tab.</p>}
        </section>}

        {tab === "returns" && <section className="space-y-2">
          {!d.returns.length && <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-400">No bikes returned on this day</p>}
          {d.returns.map((r) => (
            <div key={r.booking} className="rounded-2xl bg-white p-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><Plate v={r.plate} /><p className="mt-1 truncate text-sm font-bold">{r.customer}</p><p className="text-xs text-slate-500">{r.bike} · returned {time(r.at)}</p></div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${r.balance > 0 ? "bg-red-100 text-brand-red" : "bg-emerald-100 text-emerald-700"}`}>{r.balance > 0 ? `Due ${rs(r.balance)}` : "Settled ✓"}</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t pt-2"><Stat label="Final bill" value={r.total} /><Stat label="Paid" value={r.paid} tone="text-emerald-700" />
                <div><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Rating</p><p className="text-sm text-amber-500">{r.rating ? "★".repeat(r.rating) : "—"}</p></div></div>
            </div>))}
        </section>}

        {tab === "week" && <section className="space-y-2">
          {d.days.map((x) => (
            <button key={x.date} onClick={() => { setDate(x.date); setTab("sales"); }} className={`block w-full rounded-2xl bg-white p-3 text-left shadow-sm ${x.date === d.date ? "ring-2 ring-brand-red" : ""}`}>
              <div className="flex items-center justify-between gap-2"><p className="text-sm font-bold">{dayName(x.date, true)}{x.date === today ? " · Today" : ""}</p><p className="text-base font-extrabold">{rs(x.income)}</p></div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${(x.income / maxDay) * 100}%` }} /></div>
              <p className="mt-1.5 text-xs text-slate-500">Rentals {rs(x.rentals)} · Workshop −{rs(x.parts + x.garage)} · Exp −{rs(x.expenses)} · <b className="text-slate-700">Net {rs(x.net)}</b></p>
            </button>))}
        </section>}

        <button onClick={() => window.print()} className="w-full rounded-2xl border bg-white py-3 text-sm font-bold print:hidden">🖨 Print this day</button>
      </>}
    </div>
  );
}
