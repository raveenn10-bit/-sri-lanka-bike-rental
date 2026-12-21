"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare, BookOpen, LayoutDashboard, CalendarClock, Users, Wallet, Wrench, Globe, ShieldCheck, ShoppingCart, LogOut, Menu, X, ExternalLink } from "lucide-react";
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
import { GarageManager } from "./GarageManager";
import { FinanceView } from "./FinanceView";

type Access = { role: "admin" | "staff"; user: string; perms: string[] };
type Key = "overview" | "rentals" | "customers" | "finance" | "fleet" | "sms" | "website" | "access" | "guide";
const NAV: { key: Key; label: string; icon: React.ComponentType<{ className?: string }>; perm?: string; admin?: boolean }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard, admin: true },
  { key: "rentals", label: "Rentals", icon: CalendarClock, perm: "rentals" },
  { key: "customers", label: "Customers", icon: Users, perm: "customers" },
  { key: "finance", label: "Finance", icon: Wallet, perm: "finance" },
  { key: "fleet", label: "Fleet & Workshop", icon: Wrench, perm: "fleet" },
  { key: "sms", label: "SMS", icon: MessageSquare, perm: "sms" },
  { key: "website", label: "Website", icon: Globe, admin: true },
  { key: "access", label: "Staff & Access", icon: ShieldCheck, admin: true },
  { key: "guide", label: "Guide", icon: BookOpen },
];
const TABS: Partial<Record<Key, string[]>> = { website: ["Site details", "Customer reviews"], customers: ["Customers", "Account requests"], overview: ["Dashboard", "Daily report"], rentals: ["All", "Pending", "Active", "Returned"], finance: ["Daily & weekly", "Payments", "Expenses", "Parts sales"], fleet: ["Bikes & prices", "Number plates", "Garage jobs", "Spare parts", "Locations", "Old job cards"], access: ["Staff", "My account", "Backup & demo", "Audit log"], sms: ["Send", "Templates", "Settings", "Log"] };

export function AdminApp({ portal }: { portal: "admin" | "erp" }) {
  const [me, setMe] = useState<Access | null>(null);
  const [view, setView] = useState<Key>("overview"); const [tab, setTab] = useState(0); const [open, setOpen] = useState(false);
  useEffect(() => { fetch("/api/admin/me").then((r) => (r.ok ? r.json() : null)).then((a) => { setMe(a); if (a && a.role !== "admin") setView("rentals"); }); }, []);
  const allowed = NAV.filter((n) => me && (me.role === "admin" || (!n.admin && (!n.perm || me.perms.includes(n.perm)))));
  const go = (k: Key) => { setView(k); setTab(0); setOpen(false); };
  const logout = async () => { await fetch("/api/portal-auth", { method: "POST", body: JSON.stringify({ portal, action: "logout" }) }); location.href = `/${portal}/login`; };
  const t = TABS[view]?.[tab];

  const Side = (
    <nav className="flex h-full flex-col gap-1 p-3">
      <div className="mb-4 flex items-center gap-2 px-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/images/logo-round.png" alt="SLBR" className="h-11 w-11 rounded-full" />
        <div className="leading-tight"><p className="text-sm font-extrabold text-white">{portal === "admin" ? "Admin" : "ERP"} Console</p><p className="text-[10px] text-slate-400">{me?.user ?? "…"} · {me?.role}</p></div></div>
      {allowed.map((n) => <button key={n.key} onClick={() => go(n.key)} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${view === n.key ? "bg-brand-red text-white shadow" : "text-slate-300 hover:bg-white/10"}`}><n.icon className="h-4 w-4" />{n.label}</button>)}
      {(me?.role === "admin" || me?.perms.includes("pos")) && <Link href="/pos" className="mt-2 flex items-center gap-3 rounded-xl border border-white/15 px-3 py-2.5 text-sm font-bold text-white hover:bg-white/10"><ShoppingCart className="h-4 w-4" />Open POS</Link>}
      <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-slate-400 hover:text-white"><ExternalLink className="h-4 w-4" />View website</Link>
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs text-red-300 hover:text-white"><LogOut className="h-4 w-4" />Sign out</button>
      </div>
    </nav>);

  return (
    <div className="min-h-screen bg-slate-100 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-brand-charcoal lg:block">{Side}</aside>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)}><aside className="h-full w-72 bg-brand-charcoal" onClick={(e) => e.stopPropagation()}>{Side}</aside></div>}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-white/95 px-4 py-3 backdrop-blur">
        <button onClick={() => setOpen(true)} className="rounded-lg border p-2 lg:hidden" aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        <h1 className="text-lg font-extrabold text-brand-charcoal">{NAV.find((n) => n.key === view)?.label}</h1>
      </header>
      {TABS[view] && <div className="flex gap-1 overflow-x-auto border-b bg-white px-4">{TABS[view]!.map((l, i) =>
        <button key={l} onClick={() => setTab(i)} className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-bold ${i === tab ? "border-brand-red text-brand-red" : "border-transparent text-slate-500"}`}>{l}</button>)}</div>}
      <main className="space-y-4 p-3 sm:p-6">
        {!me && <p className="text-sm text-slate-500">Loading…</p>}
        {me && t === "Dashboard" && <Overview />}
        {me && t === "Daily report" && <DailyReport />}
        {me && t === "Parts sales" && <ModuleTable table="part_sales" />}
        {me && t === "Backup & demo" && <BackupPanel />}
        {me && t === "My account" && <AdminAccount />}
        {me && view === "rentals" && <BookingsManager key={t} status={t === "All" ? undefined : t?.toLowerCase()} />}
        {me && t === "Customers" && <MembersManager />}
        {me && t === "Account requests" && <RequestsPanel />}
        {me && t === "Daily & weekly" && <FinanceView />}
        {me && t === "Payments" && <ModuleTable table="payments" />}
        {me && t === "Expenses" && <ModuleTable table="expenses" />}
        {me && t === "Bikes & prices" && <ModuleTable table="bike_models" />}
        {me && t === "Number plates" && <ModuleTable table="bike_units" />}
        {me && t === "Old job cards" && <ModuleTable table="job_cards" />}
        {me && t === "Garage jobs" && <GarageManager admin={me.role === "admin"} />}
        {me && t === "Locations" && <ModuleTable table="locations" />}
        {me && t === "Spare parts" && <ModuleTable table="spare_parts" />}
        {me && t === "Site details" && <WebsiteEditor />}
        {me && t === "Customer reviews" && <ModuleTable table="reviews" />}
        {me && t === "Staff" && <StaffManager />}
        {me && t === "Audit log" && <ModuleTable table="audit_logs" />}
        {me && view === "sms" && <SmsCenter tab={t ?? "Send"} />}
        {me && view === "guide" && <Guide />}
      </main>
    </div>
  );
}
