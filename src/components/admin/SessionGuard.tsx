"use client";
import { useEffect, useState } from "react";

// The login lasts 8 hours. If it ends while a page is still open, staff used to see confusing "no access" messages.
// Now the page asks them to sign in again on top of their work, then repeats the request that failed — nothing typed is lost.
let first: { role: string; user: string } | null = null;
let real: typeof fetch | null = null;
let waiting: Promise<void> | null = null, done: (() => void) | null = null;
let show: ((v: boolean) => void) | null = null;

async function expired() {
  try {
    const r = await real!("/api/admin/me", { cache: "no-store" });
    if (r.status === 401) return true;
    if (!r.ok) return false;
    return first?.role === "admin" && (await r.json()).role !== "admin";
  } catch { return false; }
}
if (typeof window !== "undefined" && !real) {
  real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const path = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, location.href).pathname;
    const ours = /^\/api\/(admin|pos|workshop)(\/|$)/.test(path);
    const fail = (error: string) => new Response(JSON.stringify({ error }), { status: 503, headers: { "Content-Type": "application/json" } });
    let res: Response;
    try { res = await real!(input, init); } catch (e) {
      // Without this a dropped connection left buttons on "Saving…" for ever
      if (!ours || init?.signal?.aborted) throw e;
      return fail("No connection — check the internet and try again");
    }
    if (ours && res.status >= 500 && !(res.headers.get("content-type") || "").includes("json")) return fail(`The server could not finish this (${res.status}) — please try again`);
    if ((res.status !== 401 && res.status !== 403) || !show || path === "/api/admin/me" || !/^\/api\/(admin|pos|workshop)(\/|$)/.test(path)) return res;
    if (!waiting && !(await expired())) return res;
    waiting = waiting || new Promise<void>((ok) => { done = () => { waiting = null; done = null; ok(); }; show?.(true); });
    await waiting;
    return real!(input, init);
  };
}

export function SessionGuard({ portal }: { portal: "admin" | "erp" }) {
  const [open, setOpen] = useState(false); const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    show = setOpen;
    real!("/api/admin/me").then(async (r) => { if (r.ok) { first = await r.json(); setU(first!.user); } }).catch(() => null);
    return () => { show = null; };
  }, []);
  const [stale, setStale] = useState(false);
  useEffect(() => { // a newer version was deployed while this page stayed open
    const check = () => { if (document.visibilityState === "visible") fetch("/api/version", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d?.v && process.env.NEXT_PUBLIC_BUILD && d.v !== process.env.NEXT_PUBLIC_BUILD) setStale(true); }).catch(() => null); };
    check(); const t = setInterval(check, 5 * 60e3); document.addEventListener("visibilitychange", check);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); };
  }, []);
  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const r = await real!("/api/portal-auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ portal, username: u, password: p }) });
      if (!r.ok) setErr((await r.json()).error || "Login failed");
      else if (first && u !== first.user) return location.reload(); // someone else signed in: start clean
      else { setP(""); setOpen(false); done?.(); }
    } catch { setErr("No connection — please try again"); }
    setBusy(false);
  }
  if (!open) return stale ? <button onClick={() => location.reload()} className="fixed left-1/2 top-3 z-[90] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-5 py-3 text-sm font-extrabold text-white shadow-2xl ring-2 ring-white print:hidden">🔄 New version ready — tap to update</button> : null;
  const inp = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-3 text-base font-normal";
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Sign in again">
      <form onSubmit={login} className="w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-extrabold">🔒 Please sign in again</h2>
        <p className="text-sm text-slate-600">Your login has expired (it lasts 8 hours). Sign in to continue — your page stays as it is.</p>
        <label className="block text-xs font-bold text-slate-500">Username<input className={inp} value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" required /></label>
        <label className="block text-xs font-bold text-slate-500">Password<input type="password" className={inp} value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" autoFocus required /></label>
        {err && <p className="text-sm font-bold text-brand-red">{err}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-brand-red py-3 font-extrabold text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in & continue"}</button>
      </form>
    </div>
  );
}
