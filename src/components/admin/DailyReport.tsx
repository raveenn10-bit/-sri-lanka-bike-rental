"use client";
import { useEffect, useState } from "react";
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { formatLKR } from "@/lib/utils";
import type { Cost, Income, LedgerDay } from "@/lib/ledger";
type Day = LedgerDay & { bookings: number };
type Data = { from: string; to: string; days: Day[]; income: Income[]; costs: Cost[]; pending: Cost[] };
const ago = (n: number) => new Date(Date.now() + 5.5 * 3.6e6 - n * 864e5).toISOString().slice(0, 10);
const time = (s: string) => new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z").toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit" });
const cell = (v: string | number) => { const s = typeof v === "number" ? String(v) : /^[=+\-@]/.test(v) ? `'${v}` : v; return `"${s.replace(/"/g, '""')}"`; };
const COST: Record<Cost["type"], [string, string]> = { Parts: ["Parts", "bg-orange-100 text-orange-700"], Garage: ["Garage / labour", "bg-violet-100 text-violet-700"], Expense: ["Expense", "bg-red-100 text-brand-red"] };
const Plate = ({ v }: { v: string }) => v ? <span className="inline-block whitespace-nowrap rounded-md border border-yellow-500 bg-yellow-300 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-900">{v}</span> : <span className="text-xs text-slate-400">—</span>;

export function DailyReport() {
  const [from, setFrom] = useState(ago(6)); const [to, setTo] = useState(ago(0)); const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState("");
  useEffect(() => { let live = true; setD(null); setErr("");
    fetch(`/api/admin/reports?daily=1&from=${from}&to=${to}`).then(async (r) => { const j = await r.json(); if (!live) return; r.ok ? setD(j) : setErr(j.error); }).catch(() => live && setErr("Could not load the report — check the connection"));
    return () => { live = false; }; }, [from, to]);
  const days = d?.days || [];
  const sum = (k: Exclude<keyof Day, "date">) => days.reduce((s, x) => s + x[k], 0);
  const net = sum("net"), sold = sum("parts_sales") > 0, many = days.length > 1;
  const cols: [string, Exclude<keyof Day, "date" | "bookings" | "net">, string][] = [["Rental income", "rentals", ""], ...(sold ? [["Parts sales", "parts_sales", ""] as [string, "parts_sales", string]] : []), ["Parts", "parts", "text-orange-600"], ["Garage / labour", "garage", "text-violet-700"], ["Expenses", "expenses", "text-brand-red"]];
  const csv = () => {
    if (!d) return;
    const rows: (string | number)[][] = [["Date", "Bookings", ...cols.map((c) => c[0]), "Net"], ...days.map((x) => [x.date, x.bookings, ...cols.map((c) => x[c[1]]), x.net]), ["Total", sum("bookings"), ...cols.map((c) => sum(c[1])), net], [],
      ["INCOME"], ["Date", "Time", "Vehicle number", "Bike", "Customer", "Booking", "Payment", "Method", "Amount"], ...d.income.map((i) => [i.date, time(i.at), i.plate, i.bike, i.customer, i.ref, i.kind, i.method, i.amount]), [],
      ["EXPENSES"], ["Date", "Type", "Vehicle number", "Details", "Amount"], ...d.costs.map((c) => [c.date, COST[c.type][0], c.plate, c.what, c.amount])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" })); a.download = `daily-report-${from}-to-${to}.csv`; a.click();
  };
  const T = (l: string, v: number, c = "") => <div key={l} className="rounded-2xl border bg-white p-4"><p className="text-[11px] font-bold uppercase text-slate-500">{l}</p><p className={`mt-1 text-lg font-extrabold ${c}`}>{formatLKR(v)}</p></div>;
  const th = "px-3 py-2", box = "overflow-hidden rounded-2xl border bg-white";
  return (
    <div className="space-y-4 print:space-y-2">
      <div className="flex flex-wrap items-end gap-2 rounded-2xl border bg-white p-3 print:hidden">
        {([["Today", 0, 0], ["Yesterday", 1, 1], ["7 days", 6, 0], ["30 days", 29, 0]] as const).map(([l, a, b]) => <button key={l} onClick={() => { setFrom(ago(a)); setTo(ago(b)); }} className={`rounded-lg px-3 py-2 text-xs font-bold ${from === ago(a) && to === ago(b) ? "bg-slate-900 text-white" : "bg-slate-100"}`}>{l}</button>)}
        <label className="text-xs font-bold text-slate-500">From<input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className="block rounded-lg border px-2 py-1.5 text-sm" /></label>
        <label className="text-xs font-bold text-slate-500">To<input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} className="block rounded-lg border px-2 py-1.5 text-sm" /></label>
        <div className="ml-auto flex gap-2"><button onClick={csv} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Excel / CSV</button><button onClick={() => print()} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white">Print / PDF</button></div>
      </div>
      <h2 className="hidden text-lg font-extrabold print:block">Sri Lanka Bike Rentals — Report {from} to {to}</h2>
      {!d ? <p className={`text-sm ${err ? "font-bold text-brand-red" : "text-slate-500"}`}>{err || "Loading…"}</p> : <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{cols.map(([l, k, c]) => T(l, sum(k), c))}
          <div className={`rounded-2xl p-4 text-white ${net >= 0 ? "bg-emerald-600" : "bg-brand-red"}`}><p className="text-[11px] font-bold uppercase opacity-80">{net >= 0 ? "Net profit" : "Net loss"}</p><p className="mt-1 text-lg font-extrabold">{formatLKR(net)}</p></div></div>
        {many && <div className="h-64 rounded-2xl border bg-white p-3 print:hidden"><ResponsiveContainer><ComposedChart data={[...days].reverse()}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" fontSize={10} tickFormatter={(x) => x.slice(5)} /><YAxis fontSize={10} width={55} />
          <Tooltip formatter={(v) => formatLKR(Number(v))} /><Legend /><Bar dataKey="income" name="Income" fill="#16a34a" radius={[4, 4, 0, 0]} /><Bar dataKey="cost" name="Costs" fill="#dc2626" radius={[4, 4, 0, 0]} /><Line dataKey="net" name="Net" stroke="#111827" strokeWidth={2} dot={false} /></ComposedChart></ResponsiveContainer></div>}

        <section className={box}><div className="flex items-center justify-between gap-2 bg-emerald-50 px-4 py-3"><h3 className="text-sm font-extrabold text-emerald-900">Income by vehicle ({d.income.length})</h3><b className="text-emerald-700">{formatLKR(sum("income"))}</b></div>
          {!d.income.length && <p className="p-4 text-center text-sm text-slate-400">No income in this period</p>}
          {d.income.map((i, k) => <div key={k} className="flex items-start justify-between gap-3 border-t px-4 py-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Plate v={i.plate} /><span className="text-sm font-bold">{i.bike}</span></div>
            <p className="mt-1 text-xs text-slate-500">{many ? `${i.date} · ` : ""}{time(i.at)} · {i.customer} · {i.kind} · <span className="capitalize">{i.method}</span></p></div><b className={`shrink-0 text-base ${i.amount < 0 ? "text-brand-red" : "text-emerald-700"}`}>{formatLKR(i.amount)}</b></div>)}</section>

        <section className={box}><div className="flex items-center justify-between gap-2 bg-red-50 px-4 py-3"><h3 className="text-sm font-extrabold text-red-900">Expenses — parts, garage & other ({d.costs.length})</h3><b className="text-brand-red">{formatLKR(sum("cost"))}</b></div>
          {!d.costs.length && <p className="p-4 text-center text-sm text-slate-400">No expenses in this period</p>}
          {d.costs.map((c, k) => <div key={k} className="flex items-start justify-between gap-3 border-t px-4 py-3"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2">{c.plate && <Plate v={c.plate} />}<span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${COST[c.type][1]}`}>{COST[c.type][0]}</span></div>
            <p className="mt-1 text-xs text-slate-500">{many ? `${c.date} · ` : ""}{c.what}</p></div><b className="shrink-0 text-base text-brand-red">{formatLKR(c.amount)}</b></div>)}
          {d.pending.length > 0 && <p className="border-t bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">{d.pending.length} expense(s) worth {formatLKR(d.pending.reduce((a, x) => a + x.amount, 0))} are not approved yet, so they are not counted. Approve them in Finance → Expenses.</p>}</section>

        <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className={`${th} text-left`}>Date</th><th className={th}>Bookings</th>{cols.map(([l]) => <th key={l} className={th}>{l}</th>)}<th className={th}>Net</th></tr></thead>
          <tbody>{days.map((x) => <tr key={x.date} className="border-t"><td className={`${th} whitespace-nowrap text-left font-semibold`}>{x.date}</td><td className={th}>{x.bookings}</td>{cols.map(([l, k, c]) => <td key={l} className={`${th} ${c}`}>{formatLKR(x[k])}</td>)}
            <td className={`${th} font-extrabold ${x.net >= 0 ? "text-emerald-600" : "text-brand-red"}`}>{formatLKR(x.net)}</td></tr>)}</tbody>
          <tfoot className="border-t-2 bg-slate-50 font-extrabold"><tr><td className={`${th} text-left`}>Total</td><td className={th}>{sum("bookings")}</td>{cols.map(([l, k]) => <td key={l} className={th}>{formatLKR(sum(k))}</td>)}<td className={`${th} ${net >= 0 ? "text-emerald-600" : "text-brand-red"}`}>{formatLKR(net)}</td></tr></tfoot>
        </table></div>
        <p className="text-xs text-slate-500">Income = confirmed rental payments (deposits excluded, refunds deducted). Costs = parts and garage fees from Workshop repair jobs + approved expenses.</p>
      </>}
    </div>
  );
}
