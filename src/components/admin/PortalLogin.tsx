"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, User, ArrowLeft, AlertCircle, ShieldCheck, Boxes } from "lucide-react";

export function PortalLogin({ portal }: { portal: "admin" | "erp" }) {
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isAdmin = portal === "admin";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    const r = await fetch("/api/portal-auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ portal, username, password }) });
    if (r.ok) window.location.href = `/${portal}`;
    else { setError((await r.json()).error || "Login failed"); setLoading(false); }
  }

  return (
    <div className={`relative flex min-h-screen items-center justify-center overflow-hidden px-4 ${isAdmin ? "bg-brand-charcoal" : "bg-[#1a0606]"}`}>
      <div className="absolute -left-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-brand-red/30 blur-3xl" />
      <div className="absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-red-900/40 blur-3xl" />
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/95 p-8 shadow-2xl backdrop-blur">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo-dark.webp" alt="Sri Lanka Bike Rentals" className="mx-auto mb-4 h-20 w-auto" />
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-red"><ArrowLeft className="h-3.5 w-3.5" />Back to website</Link>
        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-red text-white">{isAdmin ? <ShieldCheck className="h-6 w-6" /> : <Boxes className="h-6 w-6" />}</div>
          <div>
            <h1 className="text-xl font-extrabold text-brand-charcoal">{isAdmin ? "Admin Portal" : "ERP & POS Portal"}</h1>
            <p className="text-xs text-slate-500">Sri Lanka Bike Rentals — authorised staff only</p>
          </div>
        </div>
        <label className="mt-6 block text-xs font-bold uppercase text-slate-600">Username</label>
        <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 px-3"><User className="h-4 w-4 text-slate-400" />
          <input required value={username} onChange={(e) => setU(e.target.value)} autoComplete="username" className="w-full bg-transparent py-3 text-sm outline-none" /></div>
        <label className="mt-4 block text-xs font-bold uppercase text-slate-600">Password</label>
        <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 px-3"><Lock className="h-4 w-4 text-slate-400" />
          <input required type="password" value={password} onChange={(e) => setP(e.target.value)} autoComplete="current-password" className="w-full bg-transparent py-3 text-sm outline-none" /></div>
        {error && <p className="mt-3 flex items-center gap-2 rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-brand-deep"><AlertCircle className="h-4 w-4" />{error}</p>}
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-brand-red py-3.5 text-sm font-bold text-white transition hover:bg-brand-deep disabled:opacity-60">{loading ? "Signing in…" : "Sign in"}</button>
        <p className="mt-4 text-center text-xs text-slate-500">
          {isAdmin ? <>Need the ERP / POS? <Link href="/erp/login" className="font-bold text-brand-red">ERP Portal</Link></> : <>Administrator? <Link href="/admin/login" className="font-bold text-brand-red">Admin Portal</Link></>}
        </p>
      </motion.form>
    </div>
  );
}

export function PortalLogout({ portal, className }: { portal: "admin" | "erp"; className?: string }) {
  return (
    <button className={className} onClick={async () => { await fetch("/api/portal-auth", { method: "POST", body: JSON.stringify({ portal, action: "logout" }) }); window.location.href = `/${portal}/login`; }}>
      Sign out
    </button>
  );
}
