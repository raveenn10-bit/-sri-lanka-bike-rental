"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Search, Trash2 } from "lucide-react";
import { formatLKR } from "@/lib/utils";
type P = { id: string; sku: string; name: string; qty: number; sell_price_lkr: number; unit_cost_lkr: number };
type Line = { id: string; qty: number; dType: "rs" | "pct"; d: string };
export function PartsSale() {
  const [parts, setParts] = useState<P[]>([]); const [cart, setCart] = useState<Line[]>([]); const [q, setQ] = useState("");
  const [cust, setCust] = useState({ name: "", phone: "" }); const [method, setMethod] = useState("cash"); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ sale_no: string; total: number; discount: number; profit: number } | null>(null); const [key, setKey] = useState(() => crypto.randomUUID());
  const load = () => fetch("/api/pos/parts").then(async (r) => { const j = await r.json(); r.ok ? setParts(j.parts) : setMsg(j.error); });
  useEffect(() => { load(); }, []);
  const part = (id: string) => parts.find((p) => p.id === id)!;
  const add = (p: P) => { if (p.qty <= 0) return; const ex = cart.find((l) => l.id === p.id); setCart(ex ? cart.map((l) => (l.id === p.id ? { ...l, qty: Math.min(p.qty, l.qty + 1) } : l)) : [...cart, { id: p.id, qty: 1, dType: "rs", d: "" }]); };
  const disc = (l: Line) => { const g = part(l.id).sell_price_lkr * l.qty; const v = Number(l.d) || 0; return Math.min(g, Math.round(l.dType === "pct" ? (g * Math.min(100, v)) / 100 : v)); };
  const sub = cart.reduce((s, l) => s + part(l.id).sell_price_lkr * l.qty, 0), dsum = cart.reduce((s, l) => s + disc(l), 0);
  const upd = (id: string, ch: Partial<Line>) => setCart(cart.map((l) => (l.id === id ? { ...l, ...ch } : l)));
  async function checkout() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/pos/parts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: cart.map((l) => ({ id: l.id, qty: l.qty, discount: disc(l) })), customer_name: cust.name, customer_phone: cust.phone, method, idempotency_key: key }) });
    const j = await r.json(); setBusy(false); if (!r.ok) return setMsg(j.error); setDone(j); load();
  }
  const list = parts.filter((p) => !q || (p.name + p.sku).toLowerCase().includes(q.toLowerCase()));
  if (done) return <div className="mx-auto max-w-md rounded-3xl bg-white p-6 text-center shadow-xl"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" /><h2 className="mt-2 text-xl font-extrabold">Sale saved</h2><p className="text-sm text-slate-500">{done.sale_no}</p>
    <div className="my-4 grid grid-cols-3 gap-2 text-sm"><div className="rounded-xl bg-slate-50 p-3">Total<br /><b>{formatLKR(done.total)}</b></div><div className="rounded-xl bg-amber-50 p-3">Discount<br /><b>{formatLKR(done.discount)}</b></div><div className="rounded-xl bg-emerald-50 p-3">Profit<br /><b>{formatLKR(done.profit)}</b></div></div>
    <button onClick={() => { setDone(null); setCart([]); setCust({ name: "", phone: "" }); setKey(crypto.randomUUID()); }} className="w-full rounded-xl bg-brand-red py-3 font-bold text-white">New sale</button></div>;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
      <section>
        <div className="mb-3 flex items-center gap-2 rounded-xl border bg-white px-3"><Search className="h-5 w-5 text-slate-400" /><input className="w-full py-3 outline-none" placeholder="Search part or SKU" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{list.map((p) => <button key={p.id} disabled={p.qty <= 0} onClick={() => add(p)} className="rounded-2xl bg-white p-3 text-left shadow-sm active:scale-[.98] disabled:opacity-40">
          <p className="text-sm font-extrabold leading-tight">{p.name}</p><p className="text-[11px] text-slate-400">{p.sku}</p><p className="mt-1 text-sm font-bold text-brand-red">{formatLKR(p.sell_price_lkr)}</p>
          <p className={`text-[11px] font-bold ${p.qty > 2 ? "text-emerald-600" : "text-amber-600"}`}>{p.qty} in stock</p></button>)}
          {!list.length && <p className="col-span-full rounded-2xl bg-white p-6 text-center text-sm text-slate-400">No parts — add them in Fleet & Workshop → Spare parts (with buy & sell price)</p>}</div>
      </section>
      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <div className="rounded-2xl bg-white p-3"><h2 className="mb-2 text-sm font-extrabold uppercase text-slate-500">Cart</h2>
          {!cart.length && <p className="py-4 text-center text-sm text-slate-400">Tap parts to add</p>}
          {cart.map((l) => { const p = part(l.id); return <div key={l.id} className="border-b py-2 last:border-0">
            <div className="flex items-center justify-between gap-2"><b className="text-sm">{p.name}</b><button onClick={() => setCart(cart.filter((x) => x.id !== l.id))}><Trash2 className="h-4 w-4 text-slate-400" /></button></div>
            <div className="mt-1 flex items-center gap-2"><button onClick={() => upd(l.id, { qty: Math.max(1, l.qty - 1) })} className="h-9 w-9 rounded-lg bg-slate-100 font-bold">−</button><span className="w-6 text-center font-bold">{l.qty}</span>
              <button onClick={() => upd(l.id, { qty: Math.min(p.qty, l.qty + 1) })} className="h-9 w-9 rounded-lg bg-slate-100 font-bold">+</button>
              <input inputMode="numeric" placeholder="Disc" value={l.d} onChange={(e) => upd(l.id, { d: e.target.value.replace(/[^\d]/g, "") })} className="w-16 rounded-lg border px-2 py-1.5 text-sm" />
              <button onClick={() => upd(l.id, { dType: l.dType === "rs" ? "pct" : "rs" })} className="rounded-lg bg-slate-100 px-2 py-1.5 text-xs font-bold">{l.dType === "rs" ? "Rs" : "%"}</button>
              <span className="ml-auto text-sm font-bold">{formatLKR(p.sell_price_lkr * l.qty - disc(l))}</span></div></div>; })}
        </div>
        <div className="space-y-2 rounded-2xl bg-white p-3"><input className="w-full rounded-lg border px-3 py-2.5 text-sm" placeholder="Customer name (optional)" value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} />
          <input className="w-full rounded-lg border px-3 py-2.5 text-sm" inputMode="tel" placeholder="Phone (optional)" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} />
          <div className="grid grid-cols-3 gap-1">{["cash", "bank transfer", "card"].map((m) => <button key={m} onClick={() => setMethod(m)} className={`rounded-lg border py-2 text-xs font-bold capitalize ${method === m ? "border-brand-red bg-red-50 text-brand-red" : ""}`}>{m}</button>)}</div></div>
        <div className="rounded-2xl bg-brand-charcoal p-4 text-sm text-white"><div className="flex justify-between"><span>Subtotal</span><span>{formatLKR(sub)}</span></div><div className="flex justify-between text-amber-300"><span>Discounts</span><span>-{formatLKR(dsum)}</span></div>
          <div className="mt-2 flex justify-between border-t border-white/20 pt-2 text-lg font-extrabold"><span>Total</span><span>{formatLKR(sub - dsum)}</span></div></div>
        {msg && <p className="text-sm font-bold text-brand-red">{msg}</p>}
        <button disabled={busy || !cart.length} onClick={checkout} className="w-full rounded-2xl bg-brand-red py-4 text-lg font-extrabold text-white disabled:opacity-40">{busy ? "Saving…" : `Complete sale · ${formatLKR(sub - dsum)}`}</button>
      </aside>
    </div>
  );
}
