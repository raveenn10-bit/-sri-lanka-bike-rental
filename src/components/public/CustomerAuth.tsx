"use client";
import { useState } from "react";
import Link from "next/link";
import { User, AlertCircle, CheckCircle2 } from "lucide-react";

export function CustomerAuth({ mode }: { mode: "login" | "register" }) {
  const [f, setF] = useState({ name: "", nic: "", phone: "", email: "", message: "" });
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setLoading(true);
    const r = mode === "login"
      ? await fetch("/api/customer/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.name, nic: f.nic }) })
      : await fetch("/api/customer/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ full_name: f.name, nic: f.nic, phone: f.phone, email: f.email, message: f.message }) });
    const d = await r.json(); setLoading(false);
    if (!r.ok) return setMsg(d.error);
    if (mode === "login") location.href = "/customer/dashboard"; else setOk(true);
  }
  const input = "w-full rounded-xl border border-slate-200 bg-brand-surface px-4 py-3 text-sm outline-none focus:border-brand-red";
  if (ok) return <div className="mx-auto max-w-md px-4 py-16"><div className="rounded-3xl border bg-white p-7 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
    <h1 className="mt-2 text-lg font-extrabold">Request sent</h1><p className="mt-1 text-sm text-slate-600">Our team will verify your details and activate your account. You can then sign in with your full name and NIC.</p>
    <Link href="/customer/login" className="mt-4 inline-block font-bold text-brand-red">Go to sign in</Link></div></div>;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form onSubmit={submit} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3"><div className="rounded-full bg-red-50 p-2.5 text-brand-red"><User className="h-5 w-5" /></div>
          <div><h1 className="text-lg font-extrabold text-brand-charcoal">{mode === "login" ? "Customer Login" : "Request an account"}</h1>
            <p className="text-xs text-slate-500">{mode === "login" ? "Use your full name and NIC / passport number" : "We'll verify and activate it for you"}</p></div></div>
        <input required placeholder="Full name (as on your NIC)" value={f.name} onChange={set("name")} className={input} />
        <input required={mode === "login"} placeholder="NIC / Passport number" value={f.nic} onChange={set("nic")} className={input + " uppercase"} />
        {mode === "register" && <><input required type="tel" placeholder="Phone (07X XXX XXXX)" value={f.phone} onChange={set("phone")} className={input} />
          <input type="email" placeholder="Email (optional)" value={f.email} onChange={set("email")} className={input} />
          <textarea rows={2} placeholder="Message (optional)" value={f.message} onChange={set("message")} className={input} /></>}
        {msg && <p className="flex items-start gap-2 text-xs font-semibold text-brand-deep"><AlertCircle className="h-4 w-4 shrink-0" />{msg}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-brand-red py-3 text-sm font-bold text-white hover:bg-brand-deep">{loading ? "Please wait…" : mode === "login" ? "Sign in" : "Send request"}</button>
        <p className="text-center text-xs text-slate-500">{mode === "login" ? <>No account yet? <Link href="/customer/register" className="font-bold text-brand-red">Request one</Link></> : <>Already a customer? <Link href="/customer/login" className="font-bold text-brand-red">Sign in</Link></>}</p>
      </form>
    </div>
  );
}
