"use client";
import { useCallback, useEffect, useState } from "react";
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { formatLKR } from "@/lib/utils";
type Day = { date: string; bookings: number; rental_income: number; parts_sales: number; parts_cost: number; expenses: number; workshop: number; income: number; cost: number; net: number };
const today = () => new Date(Date.now() + 5.5 * 3.6e6).toISOString().slice(0, 10);
const ago = (n: number) => new Date(Date.now() + 5.5 * 3.6e6 - n * 864e5).toISOString().slice(0, 10);

export function DailyReport() {
  const [from, setFrom] = useState(ago(6)); const [to, setTo] = useState(today()); const [days, setDays] = useState<Day[] | null>(null); const [err, setErr] = useState("");
  const load = useCallback(() => { setDays(null); fetch(`/api/admin/reports?daily=1&from=${from}&to=${to}`).then(async (r) => { const j = await r.json(); r.ok ? setDays(j.days) : setErr(j.error); }); }, [from, to]);
  useEffect(() => { load(); }, [load]);
  const sum = (k: keyof Day) => (days || []).reduce((s, d) => s + Number(d[k]), 0);
  const csv = () => { const h = ["Date", "Bookings", "Rental income", "Parts sales", "Parts cost", "Expenses", "Workshop", "Net"]; const rows = (days || []).map((d) => [d.date, d.bookings, d.rental_income, d.parts_sales, d.parts_cost, d.expenses, d.workshop, d.net].join(","));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([[h.join(","), ...rows].join("\n")], { type: "text/csv" })); a.download = `daily-report-${from}-to-${to}.csv`; a.click(); };
  const net = sum("net");
  const T = (l: string, v: number, c = "") => <div className="rounded-2xl border bg-white p-4"><p className="text-[11px] font-bold uppercase text-slate-500">{l}</p><p className={`mt-1 text-lg font-extrabold ${c}`}>{formatLKR(v)}</p></div>;
  return (
    <div className="space-y-4 print:space-y-2">
      <div className="flex flex-wrap items-end gap-2 rounded-2xl border bg-white p-3 print:hidden">
        {[["Today", 0, 0], ["Yesterday", 1, 1], ["7 days", 6, 0], ["30 days", 29, 0]].map(([l, a, b]) => <button key={l as string} onClick={() => { setFrom(ago(a as number)); setTo(ago(b as number)); }} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold">{l}</button>)}
        <label className="text-xs font-bold text-slate-500">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="block rounded-lg border px-2 py-1.5 text-sm" /></label>
        <label className="text-xs font-bold text-slate-500">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="block rounded-lg border px-2 py-1.5 text-sm" /></label>
        <div className="ml-auto flex gap-2"><button onClick={csv} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white">Excel / CSV</button><button onClick={() => print()} className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white">Print / PDF</button></div>
      </div>
      <h2 className="hidden text-lg font-extrabold print:block">Sri Lanka Bike Rentals — Report {from} to {to}</h2>
      {!days ? <p className="text-sm text-slate-500">{err || "Loading…"}</p> : <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">{T("Rental income", sum("rental_income"))}{T("Parts sales", sum("parts_sales"))}{T("Parts cost", sum("parts_cost"), "text-slate-500")}{T("Expenses", sum("expenses"), "text-brand-red")}{T("Workshop", sum("workshop"), "text-orange-600")}
          <div className={`rounded-2xl p-4 text-white ${net >= 0 ? "bg-emerald-600" : "bg-brand-red"}`}><p className="text-[11px] font-bold uppercase opacity-80">{net >= 0 ? "Net profit" : "Net loss"}</p><p className="mt-1 text-lg font-extrabold">{formatLKR(net)}</p></div></div>
        <div className="h-64 rounded-2xl border bg-white p-3 print:hidden"><ResponsiveContainer><ComposedChart data={[...days].reverse()}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" fontSize={10} tickFormatter={(d) => d.slice(5)} /><YAxis fontSize={10} width={55} />
          <Tooltip formatter={(v) => formatLKR(Number(v))} /><Legend /><Bar dataKey="income" name="Income" fill="#16a34a" radius={[4, 4, 0, 0]} /><Bar dataKey="cost" name="Costs" fill="#dc2626" radius={[4, 4, 0, 0]} /><Line dataKey="net" name="Net" stroke="#111827" strokeWidth={2} dot={false} /></ComposedChart></ResponsiveContainer></div>
        <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-right text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-3 py-2 text-left">Date</th><th className="px-3 py-2">Bookings</th><th className="px-3 py-2">Rental income</th><th className="px-3 py-2">Parts sales</th><th className="px-3 py-2">Parts cost</th><th className="px-3 py-2">Expenses</th><th className="px-3 py-2">Workshop</th><th className="px-3 py-2">Net</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.date} className="border-t"><td className="px-3 py-2 text-left font-semibold">{d.date}</td><td className="px-3 py-2">{d.bookings}</td><td className="px-3 py-2">{formatLKR(d.rental_income)}</td><td className="px-3 py-2">{formatLKR(d.parts_sales)}</td>
            <td className="px-3 py-2 text-slate-500">{formatLKR(d.parts_cost)}</td><td className="px-3 py-2 text-brand-red">{formatLKR(d.expenses)}</td><td className="px-3 py-2 text-orange-600">{formatLKR(d.workshop)}</td>
            <td className={`px-3 py-2 font-extrabold ${d.net >= 0 ? "text-emerald-600" : "text-brand-red"}`}>{formatLKR(d.net)}</td></tr>)}</tbody>
          <tfoot className="border-t-2 bg-slate-50 font-extrabold"><tr><td className="px-3 py-2 text-left">Total</td><td className="px-3 py-2">{sum("bookings")}</td><td className="px-3 py-2">{formatLKR(sum("rental_income"))}</td><td className="px-3 py-2">{formatLKR(sum("parts_sales"))}</td><td className="px-3 py-2">{formatLKR(sum("parts_cost"))}</td><td className="px-3 py-2">{formatLKR(sum("expenses"))}</td><td className="px-3 py-2">{formatLKR(sum("workshop"))}</td><td className={`px-3 py-2 ${net >= 0 ? "text-emerald-600" : "text-brand-red"}`}>{formatLKR(net)}</td></tr></tfoot>
        </table></div>
        <p className="text-xs text-slate-500">Income = confirmed rental payments (deposits excluded, refunds deducted) + parts sales. Costs = parts cost + approved expenses + workshop job cards.</p>
      </>}
    </div>
  );
}
