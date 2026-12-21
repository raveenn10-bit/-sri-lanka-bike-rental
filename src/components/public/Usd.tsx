"use client";
import { useEffect, useState } from "react";
type Fx = { rate: number; updated: string; source: string };
let cache: Promise<Fx> | null = null;
const loadFx = () => (cache ||= fetch("/api/fx").then((r) => r.json()).catch(() => ({ rate: 0, updated: "", source: "" })));
export function useFx() { const [fx, setFx] = useState<Fx | null>(null); useEffect(() => { loadFx().then(setFx); }, []); return fx; }
/** Shows "≈ US$ 12" next to an LKR amount. LKR stays the billing currency. */
export function Usd({ lkr, className = "" }: { lkr: number; className?: string }) {
  const fx = useFx(); if (!fx?.rate || !lkr) return null;
  const v = lkr / fx.rate;
  return <span className={`text-[0.8em] font-semibold text-slate-500 ${className}`}>≈ US${v < 100 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US")}</span>;
}
export function FxNote({ className = "" }: { className?: string }) {
  const fx = useFx(); if (!fx?.rate) return null;
  const t = fx.updated ? new Date(fx.updated).toLocaleString("en-LK", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" }) : "—";
  return <p className={`text-[11px] text-slate-500 ${className}`}>USD shown for reference: 1 USD = LKR {fx.rate.toFixed(2)} (updated {t}). All bills are charged in LKR.</p>;
}
