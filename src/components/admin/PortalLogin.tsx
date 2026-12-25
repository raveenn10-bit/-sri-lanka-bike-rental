"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Lock, User, ArrowLeft, AlertCircle } from "lucide-react";
import { ExitWave, FluidWaves } from "@/components/auth/FluidWaves";
import styles from "@/components/auth/auth.module.css";

const SPLASH = 0.85; // seconds the logo holds the screen; only on the first visit of a browser session
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function PortalLogin({ portal }: { portal: "admin" | "erp" }) {
  const [username, setU] = useState("");
  const [password, setP] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [missing, setMissing] = useState<{ u?: boolean; p?: boolean }>({});
  const [ready, setReady] = useState(false); const [leaving, setLeaving] = useState(false); const [delay, setDelay] = useState(0);
  const startAt = useRef(0); const logo = useRef<HTMLImageElement>(null); const uRef = useRef<HTMLInputElement>(null); const pRef = useRef<HTMLInputElement>(null);
  const isAdmin = portal === "admin";

  // Logo reveal in the centre, then it glides to its corner as the waves unfold. Any key or tap skips the wait.
  useIsoLayoutEffect(() => {
    const el = logo.current!; let seen = true;
    try { seen = !!sessionStorage.getItem("slbr-login-intro"); sessionStorage.setItem("slbr-login-intro", "1"); } catch { /* private mode: no splash */ }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches; const splash = !seen && !still;
    startAt.current = splash ? SPLASH : 0; setDelay(startAt.current); setReady(true);
    if (still || !el.animate) return;
    const r = el.getBoundingClientRect(), k = Math.min(2.4, (innerWidth * 0.62) / Math.max(1, r.width));
    const mid = `translate(${innerWidth / 2 - r.left - (r.width * k) / 2}px, ${innerHeight / 2 - r.top - (r.height * k) / 2}px) scale(${k})`;
    if (!splash) { const a = el.animate([{ opacity: 0, transform: "translateY(-10px) scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: 250, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }); return () => a.cancel(); }
    const total = SPLASH * 1000 + 1150;
    const a = el.animate([
      { opacity: 0, transform: `${mid} scale(.8)`, easing: "cubic-bezier(.22,1,.36,1)" },
      { opacity: 1, transform: `${mid} scale(1)`, offset: 600 / total },
      { opacity: 1, transform: `${mid} scale(1)`, offset: (SPLASH * 1000 + 60) / total, easing: "cubic-bezier(.76,0,.24,1)" },
      { opacity: 1, transform: "translate(0px, 0px) scale(1) scale(1)" }], { duration: total, fill: "backwards" });
    const t0 = performance.now();
    const skip = () => { const now = (performance.now() - t0) / 1000; if (now < SPLASH) { startAt.current = now; a.currentTime = SPLASH * 1000 + 60; setDelay(now); } off(); };
    const off = () => { removeEventListener("keydown", skip); removeEventListener("pointerdown", skip); };
    addEventListener("keydown", skip); addEventListener("pointerdown", skip);
    return () => { off(); a.cancel(); };
  }, []);
  // Returning with the browser's Back button must not show the closed curtain
  useEffect(() => { const back = (e: PageTransitionEvent) => { if (e.persisted) { setLeaving(false); setLoading(false); setP(""); } }; addEventListener("pageshow", back); return () => removeEventListener("pageshow", back); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (loading) return;
    const m = { u: !username, p: !password }; setMissing(m); setError("");
    if (m.u || m.p) { (m.u ? uRef : pRef).current?.focus(); return; }
    setLoading(true);
    try {
      const r = await fetch("/api/portal-auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ portal, username, password }) });
      if (r.ok) { setShow(false); setLeaving(true); return; }
      setError((await r.json().catch(() => ({}))).error || "Login failed");
    } catch { setError("No connection — check the internet and try again"); }
    setLoading(false);
  }

  return (
    <div className={`${styles.root} ${ready ? "" : styles.boot}`} style={{ "--d": `${delay}s` } as React.CSSProperties}>
      <FluidWaves startAt={startAt} playing={ready} />
      <header id="auth-hero" className={styles.hero}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={logo} src="/images/logo.webp" alt="Sri Lanka Bike Rentals" width={1400} height={834} className={styles.logo} />
        <div className={styles.words}>
          <h1 className={`${styles.title} ${styles.wipe}`}>Welcome back</h1>
          <p className={`${styles.sub} ${styles.wipe}`}>{isAdmin ? "Admin Portal" : "ERP & POS Portal"} — authorised staff only</p>
        </div>
      </header>
      <main className={styles.panel}>
        <form onSubmit={submit} noValidate className={styles.up} aria-busy={loading}>
          <div className={`${styles.field} ${missing.u ? styles.bad : ""}`}>
            <label htmlFor="login-user">Username</label>
            <div className={styles.row}><User size={19} aria-hidden="true" />
              <input id="login-user" ref={uRef} value={username} onChange={(e) => { setU(e.target.value); setMissing((x) => ({ ...x, u: false })); }} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" aria-required="true" aria-invalid={!!missing.u} aria-describedby={missing.u ? "login-user-err" : undefined} /></div>
            {missing.u && <p id="login-user-err" role="alert" className={styles.hint}>Enter your username</p>}
          </div>
          <div className={`${styles.field} ${missing.p ? styles.bad : ""}`}>
            <label htmlFor="login-pass">Password</label>
            <div className={styles.row}><Lock size={19} aria-hidden="true" />
              <input id="login-pass" ref={pRef} type={show ? "text" : "password"} value={password} onChange={(e) => { setP(e.target.value); setMissing((x) => ({ ...x, p: false })); }} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" aria-required="true" aria-invalid={!!missing.p} aria-describedby={missing.p ? "login-pass-err" : undefined} />
              <button type="button" onClick={() => setShow(!show)} aria-label="Show password" aria-pressed={show} className={`${styles.eye} ${show ? "" : styles.hiddenPw}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /><path className={styles.lash} d="M4 4l16 16" /></svg></button></div>
            {missing.p && <p id="login-pass-err" role="alert" className={styles.hint}>Enter your password</p>}
          </div>
          <div>
            {error && <p role="alert" className={styles.error}><AlertCircle size={18} aria-hidden="true" />{error}</p>}
            <button type="submit" disabled={loading} className={styles.button}><span>{loading ? <><i className={styles.spin} aria-hidden="true" />Signing in…</> : "Sign in"}</span></button>
          </div>
          <div className={styles.links}>
            <Link href="/"><ArrowLeft size={16} aria-hidden="true" />Back to website</Link>
            {isAdmin ? <Link href="/erp/login">Need the ERP / POS? <b>ERP Portal</b></Link> : <Link href="/admin/login">Administrator? <b>Admin Portal</b></Link>}
          </div>
        </form>
      </main>
      {leaving && <><ExitWave onCovered={() => { window.location.href = `/${portal}`; }} />
        <div className={styles.bye} role="status" aria-label="Signed in, opening the dashboard">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.webp" alt="" />
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div></>}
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
