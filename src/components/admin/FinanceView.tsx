"use client";
import { useEffect, useState } from "react";
import { formatLKR } from "@/lib/utils";

type Sale = { at: string; type: string; what: string; plate: string; bike: string; customer: string; ref: string; method: string; amount: number };
type Ret = { plate: string; bike: string; customer: string; booking: string; at: string; total: number; paid: number; balance: number; status: string; rating: number | null };
type Day = { day: string; rentals: number; parts: number; income: number; expenses: number; net: number };
type Data = { date: string; weekStart: string; weekEnd: string; today: Day; week: Omit<Day, "day">; days: Day[]; sales: Sale[]; returns: Ret[]; expenses: { created_at: string; category: string; description: string; amount_lkr: number }[] };
const slToday = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);
const time = (s: string) => new Date((s.includes("T") ? s : s.replace(" ", "T") + "Z")).toLocaleTimeString("en-LK", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit" });
const dayName = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const shift = (d: string, n: number) => new Date(new Date(d + "T00:00:00Z").getTime() + n * 864e5).toISOString().slice(0, 10);

export function FinanceView() {
  const [date, setDate] = useState(slToday()); const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState("");
  useEffect(() => { setD(null); fetch(`/api/admin/finance?date=${date}`).then(async (r) => { const j = await r.json(); r.ok ? setD(j) : setErr(j.error); }); }, [date]);
  const card = "rounded-2xl bg-white p-4 shadow-sm";
  if (err) return <p className="text-brand-red">{err}</p>;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setDate(shift(date, -1))} className="rounded-lg border bg-white px-3 py-2 font-bold">‹</button>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border px-3 py-2 font-bold" />
        <button onClick={() => setDate(shift(date, 1))} className="rounded-lg border bg-white px-3 py-2 font-bold">›</button>
        <button onClick={() => setDate(slToday())} className="rounded-lg bg-brand-charcoal px-3 py-2 text-sm font-bold text-white">Today</button>
        <button onClick={() => window.print()} className="ml-auto rounded-lg border bg-white px-3 py-2 text-sm font-bold">🖨 Print</button>
      </div>
      {!d ? <p className="text-slate-400">Loading…</p> : <>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className={card}><p className="text-xs font-bold uppercase text-slate-500">Today · {dayName(d.date)}</p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-700">{formatLKR(d.today.income)}</p>
            <p className="mt-1 text-xs text-slate-500">Rentals {formatLKR(d.today.rentals)} · Parts {formatLKR(d.today.parts)} · Expenses {formatLKR(d.today.expenses)} · <b>Net {formatLKR(d.today.net)}</b></p></div>
          <div className={card}><p className="text-xs font-bold uppercase text-slate-500">This week · {dayName(d.weekStart)} – {dayName(d.weekEnd)}</p>
            <p className="mt-1 text-3xl font-extrabold text-brand-charcoal">{formatLKR(d.week.income)}</p>
            <p className="mt-1 text-xs text-slate-500">Rentals {formatLKR(d.week.rentals)} · Parts {formatLKR(d.week.parts)} · Expenses {formatLKR(d.week.expenses)} · <b>Net {formatLKR(d.week.net)}</b></p></div>
        </div>

        <div className={card}><h3 className="mb-2 font-extrabold">Week by day</h3>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Day</th><th>Rentals</th><th>Parts</th><th>Income</th><th>Expenses</th><th>Net</th></tr></thead>
            <tbody>{d.days.map((x) => <tr key={x.day} onClick={() => setDate(x.day)} className={`cursor-pointer border-t ${x.day === d.date ? "bg-red-50 font-bold" : "hover:bg-slate-50"}`}>
              <td className="py-2">{dayName(x.day)}</td><td>{formatLKR(x.rentals)}</td><td>{formatLKR(x.parts)}</td><td className="font-bold">{formatLKR(x.income)}</td><td>{formatLKR(x.expenses)}</td><td className="font-bold">{formatLKR(x.net)}</td></tr>)}</tbody></table></div></div>

        <div className={card}><h3 className="mb-2 font-extrabold">Sales on {dayName(d.date)} — first to last ({d.sales.length})</h3>
          {!d.sales.length ? <p className="text-sm text-slate-400">No sales this day</p> :
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Time</th><th>Bike no.</th><th>Customer</th><th>For</th><th>Method</th><th className="text-right">Amount</th></tr></thead>
            <tbody>{d.sales.map((s, k) => <tr key={k} className="border-t align-top">
              <td className="whitespace-nowrap py-2 font-bold">{time(s.at)}</td>
              <td><span className="rounded bg-yellow-300 px-1.5 py-0.5 text-xs font-extrabold">{s.plate}</span><div className="text-xs text-slate-500">{s.bike}</div></td>
              <td>{s.customer}</td><td>{s.what}<div className="text-[11px] text-slate-400">{s.ref}</div></td><td className="capitalize">{s.method}</td>
              <td className="text-right font-bold">{formatLKR(s.amount)}</td></tr>)}
              <tr className="border-t-2"><td colSpan={5} className="py-2 font-extrabold">Total</td><td className="text-right font-extrabold text-emerald-700">{formatLKR(d.today.income)}</td></tr></tbody></table></div>}</div>

        <div className={card}><h3 className="mb-2 font-extrabold">Bikes returned on {dayName(d.date)} ({d.returns.length})</h3>
          {!d.returns.length ? <p className="text-sm text-slate-400">No returns this day</p> :
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-1">Time</th><th>Bike no.</th><th>Customer</th><th>Final bill</th><th>Paid</th><th>Balance</th><th>Rating</th></tr></thead>
            <tbody>{d.returns.map((r) => <tr key={r.booking} className="border-t">
              <td className="py-2 font-bold">{time(r.at)}</td><td><span className="rounded bg-yellow-300 px-1.5 py-0.5 text-xs font-extrabold">{r.plate}</span><div className="text-xs text-slate-500">{r.bike}</div></td>
              <td>{r.customer}</td><td className="font-bold">{formatLKR(r.total)}</td><td>{formatLKR(r.paid)}</td>
              <td className={r.balance > 0 ? "font-bold text-brand-red" : "text-emerald-700"}>{r.balance > 0 ? formatLKR(r.balance) : "Settled"}</td><td className="text-amber-500">{r.rating ? "★".repeat(r.rating) : "—"}</td></tr>)}</tbody></table></div>}</div>

        {d.expenses.length > 0 && <div className={card}><h3 className="mb-2 font-extrabold">Expenses on {dayName(d.date)}</h3>
          {d.expenses.map((e, k) => <div key={k} className="flex justify-between border-t py-2 text-sm"><span>{e.category} — {e.description}</span><b>{formatLKR(e.amount_lkr)}</b></div>)}</div>}
      </>}
    </div>
  );
}
