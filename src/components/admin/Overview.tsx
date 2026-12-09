"use client";
import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { CalendarClock, KeyRound, Hourglass, Users, Banknote, Receipt, Wrench, TrendingUp, Package, AlertTriangle } from "lucide-react";
import { formatLKR } from "@/lib/utils";
type R = Record<string, number> & { monthly: { m: string; revenue: number; bookings: number }[]; byModel: { name: string; bookings: number; revenue: number }[] };
export function Overview() {
  const [d, setD] = useState<R | null>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/admin/reports").then(async (r) => { const j = await r.json(); r.ok ? setD(j) : setErr(j.error); }); }, []);
  if (!d) return <div className="grid gap-3 sm:grid-cols-4">{err ? <p className="text-sm text-brand-red">{err}</p> : Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white" />)}</div>;
  const net = d.collected + d.partsProfit - d.expenses - d.workshop;
  const kpi: [string, string, React.ComponentType<{ className?: string }>, string][] = [
    ["Bookings", String(d.bookings), CalendarClock, "bg-blue-50 text-blue-600"], ["Active rentals", String(d.active), KeyRound, "bg-emerald-50 text-emerald-600"],
    ["Pending approval", String(d.pending), Hourglass, "bg-amber-50 text-amber-600"], ["Customers", String(d.customers), Users, "bg-violet-50 text-violet-600"],
    ["Collected", formatLKR(d.collected), Banknote, "bg-emerald-50 text-emerald-600"], ["Expenses", formatLKR(d.expenses), Receipt, "bg-red-50 text-brand-red"],
    ["Workshop costs", formatLKR(d.workshop), Wrench, "bg-orange-50 text-orange-600"], ["Parts sales", formatLKR(d.partsSales), Package, "bg-sky-50 text-sky-600"], ["Parts profit", formatLKR(d.partsProfit), TrendingUp, "bg-emerald-50 text-emerald-600"], [net >= 0 ? "Net profit" : "Net loss", formatLKR(net), TrendingUp, net >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-brand-red"],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{kpi.map(([l, v, I, c]) =>
        <div key={l} className="rounded-2xl border bg-white p-4 shadow-sm"><div className={`mb-2 inline-flex rounded-xl p-2 ${c}`}><I className="h-4 w-4" /></div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{l}</p><p className="mt-0.5 truncate text-lg font-extrabold text-brand-charcoal sm:text-xl">{v}</p></div>)}</div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border bg-white p-4 shadow-sm lg:col-span-2"><h3 className="mb-3 text-sm font-extrabold">Revenue by month</h3>
          <div className="h-64"><ResponsiveContainer><BarChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="m" fontSize={11} /><YAxis fontSize={11} width={60} />
            <Tooltip formatter={(v) => formatLKR(Number(v))} /><Bar dataKey="revenue" fill="#DC2626" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
        <div className="space-y-3">
          <div className="rounded-2xl border bg-white p-4 shadow-sm"><h3 className="mb-2 text-sm font-extrabold">Stock</h3>
            <p className="flex items-center gap-2 text-sm"><Package className="h-4 w-4 text-slate-400" />Value: <b>{formatLKR(d.stockValue)}</b></p>
            <p className={`mt-1 flex items-center gap-2 text-sm ${d.lowStock ? "text-brand-red" : "text-slate-600"}`}><AlertTriangle className="h-4 w-4" />{d.lowStock} part(s) low</p>
            <p className="mt-1 text-sm text-slate-600">{d.outstanding} rental(s) with balance due</p></div>
          <div className="rounded-2xl border bg-white p-4 shadow-sm"><h3 className="mb-2 text-sm font-extrabold">Top bikes</h3>
            {d.byModel.slice(0, 5).map((m) => <div key={m.name} className="flex justify-between border-b py-1.5 text-sm last:border-0"><span>{m.name}</span><span className="font-bold">{formatLKR(m.revenue)}</span></div>)}</div>
        </div>
      </div>
    </div>
  );
}
