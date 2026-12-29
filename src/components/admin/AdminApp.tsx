"use client";
import { PlanSettingsCard } from "./PlanSettingsCard";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MoreHorizontal, MessageSquare, BookOpen, LayoutDashboard, CalendarClock, Users, Wallet, Wrench, Globe, ShieldCheck, ShoppingCart, LogOut, X, ExternalLink } from "lucide-react";
import { BookingsManager } from "./BookingsManager";
import { MembersManager } from "./MembersManager";
import { ModuleTable } from "./ModuleTable";
import { Overview } from "./Overview";
import { StaffManager } from "./StaffManager";
import { WebsiteEditor } from "./WebsiteEditor";
import { SmsCenter } from "./SmsCenter";
import { Guide } from "./Guide";
import { DailyReport } from "./DailyReport";
import { BackupPanel } from "./BackupPanel";
import { RequestsPanel } from "./RequestsPanel";
import { AdminAccount } from "./AdminAccount";
import { Workshop } from "@/components/pos/Workshop";
import { FinanceView } from "./FinanceView";
import { SeoHealth } from "./SeoHealth";
import { ReturnsDue } from "./ReturnsDue";
import { FleetStatus } from "./FleetStatus";
import { SessionGuard } from "./SessionGuard";

type Access = { role: "admin" | "staff"; user: string; perms: string[] };
type Key = "overview" | "rentals" | "customers" | "finance" | "fleet" | "sms" | "website" | "access" | "guide";
type Nav = { key: Key; label: string; short: string; hint: string; icon: React.ComponentType<{ className?: string }>; perm?: string; admin?: boolean; color: string; soft: string; text: string };
// Each section has its own colour so staff can find things at a glance.
const NAV: Nav[] = [
  { key: "overview", label: "Overview", short: "Home", hint: "Business at a glance", icon: LayoutDashboard, admin: true, color: "from-slate-800 to-slate-950", soft: "bg-slate-100", text: "text-slate-800" },
  { key: "rentals", label: "Rentals", short: "Rentals", hint: "Bookings, active rentals & bills", icon: CalendarClock, perm: "rentals", color: "from-red-600 to-rose-700", soft: "bg-red-50", text: "text-red-600" },
  { key: "customers", label: "Customers", short: "Customers", hint: "Customers, documents & blacklist", icon: Users, perm: "customers", color: "from-blue-600 to-indigo-700", soft: "bg-blue-50", text: "text-blue-600" },
  { key: "finance", label: "Finance", short: "Finance", hint: "Daily & weekly income, payments", icon: Wallet, perm: "finance", color: "from-emerald-600 to-teal-700", soft: "bg-emerald-50", text: "text-emerald-600" },
  { key: "fleet", label: "Fleet & Workshop", short: "Fleet", hint: "Bikes, prices, workshop repairs & parts", icon: Wrench, perm: "fleet", color: "from-amber-500 to-orange-600", soft: "bg-amber-50", text: "text-amber-600" },
  { key: "sms", label: "SMS", short: "SMS", hint: "Send SMS & templates", icon: MessageSquare, perm: "sms", color: "from-violet-600 to-purple-700", soft: "bg-violet-50", text: "text-violet-600" },
  { key: "website", label: "Website", short: "Website", hint: "Site details & reviews", icon: Globe, admin: true, color: "from-cyan-600 to-sky-700", soft: "bg-cyan-50", text: "text-cyan-600" },
  { key: "access", label: "Staff & Access", short: "Staff", hint: "Staff, permissions & backups", icon: ShieldCheck, admin: true, color: "from-zinc-700 to-zinc-900", soft: "bg-zinc-100", text: "text-zinc-700" },
  { key: "guide", label: "Guide", short: "Guide", hint: "How to use the system", icon: BookOpen, color: "from-pink-500 to-fuchsia-600", soft: "bg-pink-50", text: "text-pink-600" },
];
const TABS: Partial<Record<Key, string[]>> = { website: ["Site details", "Customer reviews", "SEO health"], customers: ["Customers", "Account requests"], overview: ["Dashboard", "Daily report"], rentals: ["Returns due", "All", "Booked", "Pending", "Active", "Returned"], finance: ["Daily & weekly", "Payments", "Expenses"], fleet: ["Bikes & prices", "Number plates", "Workshop", "Locations"], access: ["Staff", "My account", "Backup & demo", "Audit log"], sms: ["Send", "Templates", "Settings", "Log"] };
const BOTTOM: Key[] = ["rentals", "customers", "finance", "fleet"];

export function AdminApp() {
  const [me, setMe] = useState<Access | null>(null);
  const [view, setView] = useState<Key>("overview"); const [tab, setTab] = useState(0); const [more, setMore] = useState(false);
  useEffect(() => { fetch("/api/admin/me").then((r) => { if (r.status === 401) location.href = "/admin/login"; return r.ok ? r.json() : null; }).then((a) => { setMe(a); if (a && a.role !== "admin") setView("rentals"); }); }, []);
  const allowed = NAV.filter((n) => me && (me.role === "admin" || (!n.admin && (!n.perm || me.perms.includes(n.perm)))));
  const go = (k: Key) => { setView(k); setTab(0); setMore(false); window.scrollTo({ top: 0 }); };
  const logout = async () => { await fetch("/api/portal-auth", { method: "POST", body: JSON.stringify({ portal: "admin", action: "logout" }) }); location.href = "/admin/login"; };
  const t = TABS[view]?.[tab];
  const cur = NAV.find((n) => n.key === view)!;
  const bottom = allowed.filter((n) => BOTTOM.includes(n.key)).slice(0, 4);
  const pos = me?.role === "admin" || me?.perms.includes("pos");

  return (
    <div className="min-h-screen bg-slate-100 pb-24 lg:pb-0 lg:pl-64">
      <SessionGuard />
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-1 overflow-y-auto bg-slate-950 p-3 lg:flex">
        <div className="mb-4 flex items-center gap-2 px-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/logo-round.png" alt="SLBR" className="h-11 w-11 rounded-full" />
          <div className="leading-tight"><p className="text-sm font-extrabold text-white">Admin Console</p><p className="text-[10px] text-slate-400">{me?.user ?? "…"} · {me?.role}</p></div></div>
        {allowed.map((n) => <button key={n.key} onClick={() => go(n.key)} className={`flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-semibold transition ${view === n.key ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${n.color} text-white`}><n.icon className="h-4 w-4" /></span>{n.label}</button>)}
        {pos && <Link href="/pos" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-brand-red px-3 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-red-700"><ShoppingCart className="h-4 w-4" />Open POS</Link>}
        <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
          <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-slate-400 hover:text-white"><ExternalLink className="h-4 w-4" />View website</Link>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs text-red-300 hover:text-white"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      </aside>

      {/* Coloured section header */}
      <header className={`bg-gradient-to-br ${cur.color} px-4 pb-4 pt-[max(env(safe-area-inset-top),14px)] text-white shadow-md sm:px-6`}>
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15"><cur.icon className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1"><h1 className="truncate text-xl font-extrabold leading-tight">{cur.label}</h1><p className="truncate text-xs text-white/75">{cur.hint}</p></div>
          {pos && <Link href="/pos" className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-900 shadow lg:hidden"><ShoppingCart className="h-4 w-4" />POS</Link>}
        </div>
        {TABS[view] && <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6">{TABS[view]!.map((l, i) =>
          <button key={l} onClick={() => setTab(i)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${i === tab ? "bg-white text-slate-900 shadow" : "bg-white/15 text-white/90 hover:bg-white/25"}`}>{l}</button>)}</div>}
      </header>

      <main className="mx-auto max-w-7xl space-y-4 p-3 sm:p-6">
        {!me && <p className="text-sm text-slate-500">Loading…</p>}
        {me && t === "Dashboard" && <>{me.role === "admin" && <PlanSettingsCard />}<ReturnsDue /><Overview /></>}
        {me && t === "Daily report" && <DailyReport />}
        {me && t === "Backup & demo" && <BackupPanel />}
        {me && t === "My account" && <AdminAccount />}
        {me && t === "Returns due" && <ReturnsDue />}
        {me && view === "rentals" && t !== "Returns due" && <BookingsManager key={t} status={t === "All" ? undefined : t === "Booked" ? "approved" : t?.toLowerCase()} />}
        {me && t === "Customers" && <MembersManager />}
        {me && t === "Account requests" && <RequestsPanel />}
        {me && t === "Daily & weekly" && <FinanceView />}
        {me && t === "Payments" && <ModuleTable table="payments" />}
        {me && t === "Expenses" && <ModuleTable table="expenses" />}
        {me && t === "Bikes & prices" && <><FleetStatus /><ModuleTable table="bike_models" /></>}
        {me && t === "Number plates" && <ModuleTable table="bike_units" />}
        {me && t === "Workshop" && <Workshop />}
        {me && t === "Locations" && <ModuleTable table="locations" />}
        {me && t === "Site details" && <WebsiteEditor />}
        {me && t === "Customer reviews" && <ModuleTable table="reviews" />}
        {me && t === "SEO health" && <SeoHealth />}
        {me && t === "Staff" && <StaffManager />}
        {me && t === "Audit log" && <ModuleTable table="audit_logs" />}
        {me && view === "sms" && <SmsCenter tab={t ?? "Send"} />}
        {me && view === "guide" && <Guide />}
      </main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {bottom.map((n) => <button key={n.key} onClick={() => go(n.key)} className="flex flex-col items-center gap-0.5 py-2">
            <span className={`flex h-8 w-12 items-center justify-center rounded-full transition ${view === n.key ? `bg-gradient-to-br ${n.color} text-white shadow` : "text-slate-400"}`}><n.icon className="h-5 w-5" /></span>
            <span className={`text-[11px] font-bold ${view === n.key ? n.text : "text-slate-500"}`}>{n.short}</span></button>)}
          <button onClick={() => setMore(true)} className="flex flex-col items-center gap-0.5 py-2">
            <span className={`flex h-8 w-12 items-center justify-center rounded-full ${!BOTTOM.includes(view) ? "bg-slate-900 text-white" : "text-slate-400"}`}><MoreHorizontal className="h-5 w-5" /></span>
            <span className="text-[11px] font-bold text-slate-500">More</span></button>
        </div>
      </nav>

      {/* "More" sheet: every section as a coloured tile */}
      {more && <div className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden" onClick={() => setMore(false)}>
        <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-4 pb-[max(env(safe-area-inset-bottom),16px)]" onClick={(e) => e.stopPropagation()}>
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200" />
          <div className="mb-4 flex items-center justify-between"><div><p className="text-lg font-extrabold">All sections</p><p className="text-xs text-slate-500">{me?.user} · {me?.role}</p></div>
            <button onClick={() => setMore(false)} className="rounded-full bg-slate-100 p-2" aria-label="Close"><X className="h-5 w-5" /></button></div>
          <div className="grid grid-cols-3 gap-3">{allowed.map((n) => <button key={n.key} onClick={() => go(n.key)} className={`flex flex-col items-center gap-2 rounded-2xl p-3 ${n.soft} ${view === n.key ? "ring-2 ring-slate-900" : ""}`}>
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${n.color} text-white shadow`}><n.icon className="h-6 w-6" /></span>
            <span className={`text-center text-xs font-bold leading-tight ${n.text}`}>{n.label}</span></button>)}</div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/" className="flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold"><ExternalLink className="h-4 w-4" />Website</Link>
            <button onClick={logout} className="flex items-center justify-center gap-2 rounded-xl bg-red-50 py-3 text-sm font-bold text-brand-red"><LogOut className="h-4 w-4" />Sign out</button>
          </div>
        </div></div>}
    </div>
  );
}
