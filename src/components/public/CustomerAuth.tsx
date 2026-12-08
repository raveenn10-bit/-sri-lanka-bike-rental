"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, AlertCircle } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

export function CustomerAuth({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [msg, setMsg] = useState(""); const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (mode === "register" && f.password !== f.confirm) return setMsg("Passwords do not match");
    if (f.password.length < 8) return setMsg("Password must be at least 8 characters");
    setLoading(true);
    if (!isSupabaseConfigured()) { router.push("/customer/dashboard"); return; } // demo mode
    const sb = createClient();
    const { error } = mode === "login"
      ? await sb.auth.signInWithPassword({ email: f.email, password: f.password })
      : await sb.auth.signUp({ email: f.email, password: f.password, options: { data: { full_name: f.name, phone: f.phone, role: "customer" }, emailRedirectTo: `${location.origin}/customer/dashboard` } });
    setLoading(false);
    if (error) return setMsg(error.message);
    if (mode === "register") return setMsg("Check your email to verify your account.");
    router.push("/customer/dashboard");
  }
  const input = "w-full rounded-xl border border-slate-200 bg-brand-surface px-4 py-3 text-sm outline-none focus:border-brand-red";
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form onSubmit={submit} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="flex items-center gap-3"><div className="rounded-full bg-red-50 p-2.5 text-brand-red"><User className="h-5 w-5" /></div>
          <h1 className="text-lg font-extrabold text-brand-charcoal">{mode === "login" ? "Customer Login" : "Create Customer Account"}</h1></div>
        {!isSupabaseConfigured() && <p className="rounded-lg bg-amber-50 p-2.5 text-xs font-semibold text-amber-800">Demo Mode — fictional sample data only. No real accounts are created.</p>}
        {mode === "register" && <><input required placeholder="Full name" value={f.name} onChange={set("name")} className={input} />
          <input required type="tel" placeholder="Phone (07X XXX XXXX)" value={f.phone} onChange={set("phone")} className={input} /></>}
        <input required type="email" placeholder="Email address" value={f.email} onChange={set("email")} className={input} />
        <input required type="password" placeholder="Password" value={f.password} onChange={set("password")} className={input} />
        {mode === "register" && <input required type="password" placeholder="Confirm password" value={f.confirm} onChange={set("confirm")} className={input} />}
        {msg && <p className="flex items-center gap-2 text-xs font-semibold text-brand-deep"><AlertCircle className="h-4 w-4" />{msg}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-brand-red py-3 text-sm font-bold text-white hover:bg-brand-deep">{loading ? "Please wait…" : mode === "login" ? "Sign in" : "Register"}</button>
        <p className="text-center text-xs text-slate-500">{mode === "login" ? <>New customer? <Link href="/customer/register" className="font-bold text-brand-red">Register</Link></> : <>Have an account? <Link href="/customer/login" className="font-bold text-brand-red">Sign in</Link></>}</p>
        <p className="text-center text-[11px] text-slate-400">Registering does not confirm a booking.</p>
      </form>
    </div>
  );
}
