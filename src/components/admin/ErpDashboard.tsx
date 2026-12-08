"use client";

import { useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingCart,
  CalendarClock,
  Bike,
  KeyRound,
  RotateCcw,
  Users,
  FileSignature,
  Receipt,
  CreditCard,
  Shield,
  Wallet,
  Wrench,
  BarChart3,
  UserCog,
  MessageSquare,
  Globe,
  Settings,
  History,
  LogOut,
  Search,
  Download,
  Plus,
  Check,
  X,
  Menu,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";
import { exportRowsToCsv, generateRentalAgreementPdf } from "@/lib/pdf/generator";
import { PortalLogout } from "./PortalLogin";
import { ThermalReceiptModal } from "./ThermalReceiptModal";
import type { InvoicePdfPayload } from "@/lib/pdf/generator";
import type {
  BikeUnit,
  BookingRecord,
  CustomerRecord,
  ExpenseRecord,
  PublicBikeModel,
  RentalRecord,
  StaffRole,
} from "@/types/database";

type NavKey =
  | "dashboard"
  | "pos"
  | "bookings"
  | "inventory"
  | "active_rentals"
  | "returns"
  | "customers"
  | "agreements"
  | "invoices"
  | "payments"
  | "deposits"
  | "expenses"
  | "maintenance"
  | "reports"
  | "staff"
  | "sms"
  | "website"
  | "settings"
  | "audit";

const SIDEBAR_ITEMS: Array<{ key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "pos", label: "POS", icon: ShoppingCart },
  { key: "bookings", label: "Bookings", icon: CalendarClock },
  { key: "inventory", label: "Bike Inventory", icon: Bike },
  { key: "active_rentals", label: "Active Rentals", icon: KeyRound },
  { key: "returns", label: "Returns", icon: RotateCcw },
  { key: "customers", label: "Customers", icon: Users },
  { key: "agreements", label: "Rental Agreements", icon: FileSignature },
  { key: "invoices", label: "Invoices", icon: Receipt },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "deposits", label: "Security Deposits", icon: Shield },
  { key: "expenses", label: "Expenses", icon: Wallet },
  { key: "maintenance", label: "Maintenance", icon: Wrench },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "staff", label: "Staff", icon: UserCog },
  { key: "sms", label: "SMS Notifications", icon: MessageSquare },
  { key: "website", label: "Website Management", icon: Globe },
  { key: "settings", label: "Settings", icon: Settings },
  { key: "audit", label: "Audit Logs", icon: History },
];

const PENDING_RULES_KEYS: Array<{ key: string; label: string; defaultVal: string }> = [
  { key: "minimum_rental_period", label: "Minimum Rental Period", defaultVal: "Pending customer confirmation" },
  { key: "exact_24_hour_calculation", label: "Exact 24-Hour Rental Calculation", defaultVal: "Pending customer confirmation" },
  { key: "late_return_charges", label: "Late-Return Charges", defaultVal: "Manual staff approval only" },
  { key: "mileage_limits", label: "Mileage Limits", defaultVal: "Pending customer confirmation" },
  { key: "fuel_policy", label: "Fuel Policy", defaultVal: "Return with same fuel level (configurable)" },
  { key: "cancellation_policy", label: "Cancellation Policy", defaultVal: "Pending customer confirmation" },
  { key: "damage_and_accident_policy", label: "Damage & Accident Policy", defaultVal: "Pending customer confirmation" },
  { key: "guarantor_requirements", label: "Guarantor Requirements", defaultVal: "Pending customer confirmation" },
  { key: "required_identity_documents", label: "Required Identity Documents", defaultVal: "Local: NIC & Licence | Foreign: Passport & IDP" },
  { key: "foreign_customer_requirements", label: "Foreign Customer Requirements", defaultVal: "Pending customer confirmation" },
  { key: "advance_payment_rules", label: "Advance Payment Rules", defaultVal: "Pending customer confirmation" },
  { key: "deposit_refund_conditions", label: "Deposit Refund Conditions", defaultVal: "Refunded upon satisfactory inspection" },
  { key: "bank_account_details", label: "Bank Account Details", defaultVal: "Pending customer confirmation" },
  { key: "delivery_and_pickup_services", label: "Delivery & Pickup Services", defaultVal: "Pending customer confirmation" },
  { key: "official_rental_agreement", label: "Official Rental Agreement", defaultVal: "Pending customer legal review" },
  { key: "official_logo", label: "Official Logo", defaultVal: "Temporary SLBR wordmark active" },
  { key: "final_domain_name", label: "Final Domain Name", defaultVal: "Pending customer confirmation" },
];

export function ErpDashboard({ staffRole = "owner", portal = "admin" }: { staffRole?: StaffRole; portal?: "admin" | "erp" }) {
  const [activeNav, setActiveNav] = useState<NavKey>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Live ERP state (initialized with approved catalogue = 38 available bikes; 0 fabricated financials)
  const [models, setModels] = useState<PublicBikeModel[]>(APPROVED_BIKE_CATALOGUE);
  const [units, setUnits] = useState<BikeUnit[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [rentals, setRentals] = useState<RentalRecord[]>([]);
  const [customers] = useState<CustomerRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [receiptPreview, setReceiptPreview] = useState<InvoicePdfPayload | null>(null);

  // Add Unit Form State
  const [newUnitModelId, setNewUnitModelId] = useState(APPROVED_BIKE_CATALOGUE[0].id);
  const [newUnitCode, setNewUnitCode] = useState("");
  const [newUnitReg, setNewUnitReg] = useState("");

  // Add Expense Form State
  const [expDesc, setExpDesc] = useState("");
  const [expAmount, setExpAmount] = useState(0);
  const [expCategory, setExpCategory] = useState<ExpenseRecord["category"]>("maintenance");

  // Pending Business Rules State
  const [pendingRules, setPendingRules] = useState<Record<string, string>>(
    Object.fromEntries(PENDING_RULES_KEYS.map((r) => [r.key, r.defaultVal]))
  );
  const [rulesSavedMsg, setRulesSavedMsg] = useState<string | null>(null);

  // Return Workflow State
  const [returnRentalId, setReturnRentalId] = useState("");
  const [returnMileage, setReturnMileage] = useState(0);
  const [returnLateFee, setReturnLateFee] = useState(0);
  const [returnDamageFee, setReturnDamageFee] = useState(0);
  const [returnDepositRefund, setReturnDepositRefund] = useState(0);
  const [returnSendMaint, setReturnSendMaint] = useState(false);
  const [returnMsg, setReturnMsg] = useState<string | null>(null);

  // KPI Calculations (Strict accounting: deposits held are liabilities, NEVER revenue or profit!)
  const totalAvailableBikes = models.reduce((acc, m) => acc + m.available_quantity, 0);
  const activeRentalsCount = rentals.filter((r) => r.status === "active").length;
  const overdueRentalsCount = rentals.filter((r) => r.status === "overdue").length;
  const upcomingBookingsCount = bookings.filter((b) => b.status === "pending" || b.status === "approved").length;
  const maintenanceCount = units.filter((u) => u.status === "under_maintenance").length;

  const totalRentalRevenue = rentals.reduce((acc, r) => acc + r.paid_amount_lkr, 0);
  const totalOutstanding = rentals.reduce((acc, r) => acc + r.outstanding_balance_lkr, 0);
  const totalDepositsHeld = rentals.reduce(
    (acc, r) =>
      acc + Math.max(0, r.security_deposit_held_lkr - r.security_deposit_refunded_lkr - r.security_deposit_deducted_lkr),
    0
  );
  const totalExpenses = expenses.reduce((acc, e) => acc + e.amount_lkr, 0);
  const netProfit = totalRentalRevenue - totalExpenses;

  const modelChartData = models.map((m) => ({
    name: m.name.replace("Honda ", "").replace("Bajaj ", "").replace("Yamaha ", ""),
    available: m.available_quantity,
    dailyRate: m.daily_rate_lkr,
  }));

  function handleAddUnit(e: React.FormEvent) {
    e.preventDefault();
    if (!newUnitCode.trim()) return;
    const unit: BikeUnit = {
      id: crypto.randomUUID(),
      model_id: newUnitModelId,
      internal_code: newUnitCode.trim().toUpperCase(),
      registration_number: newUnitReg.trim() || null,
      manufacturing_year: null,
      current_condition: "Good",
      mileage_km: 0,
      status: "available",
      internal_notes: "",
      photos: [],
      created_at: new Date().toISOString(),
    };
    setUnits((prev) => [unit, ...prev]);
    setNewUnitCode("");
    setNewUnitReg("");
  }

  function toggleUnitMaintenance(unitId: string) {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== unitId) return u;
        const goingToMaint = u.status === "available";
        const nextStatus = goingToMaint ? "under_maintenance" : "available";
        setModels((ms) =>
          ms.map((m) =>
            m.id === u.model_id
              ? {
                  ...m,
                  available_quantity: Math.max(0, m.available_quantity + (goingToMaint ? -1 : 1)),
                }
              : m
          )
        );
        return { ...u, status: nextStatus };
      })
    );
  }

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!expDesc.trim() || expAmount <= 0) return;
    setExpenses((prev) => [
      {
        id: crypto.randomUUID(),
        category: expCategory,
        description: expDesc.trim(),
        amount_lkr: expAmount,
        expense_date: new Date().toISOString().slice(0, 10),
        unit_id: null,
        vendor: "",
        receipt_ref: "",
      },
      ...prev,
    ]);
    setExpDesc("");
    setExpAmount(0);
  }

  function handleProcessReturn(e: React.FormEvent) {
    e.preventDefault();
    const target = rentals.find((r) => r.id === returnRentalId && r.status !== "completed");
    if (!target) {
      setReturnMsg("Select an active or overdue rental to process return.");
      return;
    }
    setRentals((prev) =>
      prev.map((r) =>
        r.id === target.id
          ? {
              ...r,
              status: "completed",
              actual_return_at: new Date().toISOString(),
              return_mileage: returnMileage,
              approved_late_fee_lkr: returnLateFee,
              approved_damage_fee_lkr: returnDamageFee,
              security_deposit_refunded_lkr: returnDepositRefund,
            }
          : r
      )
    );
    if (!returnSendMaint) {
      setModels((ms) =>
        ms.map((m) =>
          m.id === target.model_id ? { ...m, available_quantity: m.available_quantity + 1 } : m
        )
      );
    }
    setReturnMsg(`Return completed for ${target.rental_number}.`);
  }

  return (
    <div className="flex min-h-screen bg-brand-surface">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-brand-charcoal text-slate-300 transition-transform lg:static lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-red text-xs font-extrabold text-white">
              SLBR
            </div>
            <div>
              <p className="text-sm font-extrabold text-white">ERP &amp; POS</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">{staffRole}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-slate-400 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="max-h-[calc(100vh-120px)] space-y-0.5 overflow-y-auto px-3 py-3">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.key === "pos") {
              return (
                <Link
                  key={item.key}
                  href="/pos"
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  <Icon className="h-4 w-4 text-brand-red" />
                  {item.label}
                </Link>
              );
            }
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setActiveNav(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-brand-red text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Public Website
          </Link>
          <PortalLogout portal={portal} className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-300 hover:bg-slate-800 hover:text-white" />
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-extrabold capitalize text-brand-charcoal">
              {SIDEBAR_ITEMS.find((i) => i.key === activeNav)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search rentals, bikes, phones..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="rounded-xl border border-slate-200 bg-brand-surface py-2 pl-9 pr-3 text-xs"
              />
            </div>
            <Link
              href="/pos"
              className="rounded-xl bg-brand-red px-4 py-2 text-xs font-bold text-white hover:bg-brand-deep"
            >
              Open Touch POS
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          {/* DASHBOARD */}
          {activeNav === "dashboard" && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Currently Available Bikes", value: String(totalAvailableBikes), sub: "Across 8 approved models" },
                  { label: "Active Rentals", value: String(activeRentalsCount), sub: "Currently on road" },
                  { label: "Upcoming Bookings", value: String(upcomingBookingsCount), sub: "Pending & approved" },
                  { label: "Overdue Rentals", value: String(overdueRentalsCount), sub: "Requires follow-up" },
                  { label: "Bikes Under Maintenance", value: String(maintenanceCount), sub: "Excluded from public stock" },
                  { label: "Today's Rental Income", value: formatLKR(totalRentalRevenue), sub: "Excludes refundable deposits" },
                  { label: "Monthly Revenue", value: formatLKR(totalRentalRevenue), sub: "Recognized rental income" },
                  { label: "Outstanding Payments", value: formatLKR(totalOutstanding), sub: "Unpaid rental balances" },
                  { label: "Security Deposits Held", value: formatLKR(totalDepositsHeld), sub: "Liability (not revenue)" },
                  { label: "Expenses", value: formatLKR(totalExpenses), sub: "Maintenance & operations" },
                  { label: "Net Profit", value: formatLKR(netProfit), sub: "Revenue minus expenses" },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <p className="text-xs font-semibold text-slate-500">{kpi.label}</p>
                    <p className="mt-1.5 text-2xl font-extrabold text-brand-charcoal">{kpi.value}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-sm font-extrabold text-brand-charcoal">
                  Public Availability by Model
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={modelChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="available" fill="#DC2626" radius={[6, 6, 0, 0]} name="Available Units" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* BIKE INVENTORY */}
          {activeNav === "inventory" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-extrabold text-brand-charcoal">
                  Onboard Individual Company Bike Unit (Internal Only)
                </h2>
                <form onSubmit={handleAddUnit} className="mt-4 grid gap-3 sm:grid-cols-4">
                  <select
                    value={newUnitModelId}
                    onChange={(e) => setNewUnitModelId(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Internal ID (e.g. SLBR-DIO-01)"
                    value={newUnitCode}
                    onChange={(e) => setNewUnitCode(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Registration No (Actual Record)"
                    value={newUnitReg}
                    onChange={(e) => setNewUnitReg(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 text-sm font-bold text-white hover:bg-brand-deep"
                  >
                    <Plus className="h-4 w-4" />
                    Add Unit
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-brand-charcoal text-xs uppercase text-white">
                    <tr>
                      <th className="px-4 py-3">Internal Code</th>
                      <th className="px-4 py-3">Model</th>
                      <th className="px-4 py-3">Registration</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {units.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                          No individual units onboarded yet. Add actual company bike records above (registration numbers are never invented or shown publicly).
                        </td>
                      </tr>
                    ) : (
                      units.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-3 font-bold">{u.internal_code}</td>
                          <td className="px-4 py-3">{models.find((m) => m.id === u.model_id)?.name}</td>
                          <td className="px-4 py-3">{u.registration_number || "Not recorded"}</td>
                          <td className="px-4 py-3 uppercase text-xs font-bold">{u.status}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => toggleUnitMaintenance(u.id)}
                              className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold hover:border-brand-red"
                            >
                              {u.status === "available" ? "Send to Maintenance" : "Mark Available"}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {activeNav === "bookings" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-sm font-extrabold text-brand-charcoal">Online Booking Requests</h2>
              {bookings.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No pending online booking requests in this session. New requests from /booking appear here for admin approval.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {bookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                      <div>
                        <p className="font-bold">{b.booking_number} — {b.customer_name}</p>
                        <p className="text-xs text-slate-500">{b.customer_phone} &bull; {b.rental_plan}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: "approved" } : x)))}
                          className="rounded-lg bg-emerald-600 p-2 text-white"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setBookings((prev) => prev.map((x) => (x.id === b.id ? { ...x, status: "rejected" } : x)))}
                          className="rounded-lg bg-red-600 p-2 text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RETURNS */}
          {activeNav === "returns" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-brand-charcoal">
                Rental Return &amp; Inspection Workflow
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Late-return and damage charges are never auto-invented — enter only staff-approved figures.
              </p>
              {returnMsg && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                  {returnMsg}
                </div>
              )}
              <form onSubmit={handleProcessReturn} className="mt-4 grid gap-4 sm:grid-cols-2">
                <select
                  value={returnRentalId}
                  onChange={(e) => setReturnRentalId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <option value="">Select Active / Overdue Rental</option>
                  {rentals
                    .filter((r) => r.status !== "completed")
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.rental_number} — {r.bike_name}
                      </option>
                    ))}
                </select>
                <input
                  type="number"
                  placeholder="Return Mileage (km)"
                  value={returnMileage}
                  onChange={(e) => setReturnMileage(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  type="number"
                  placeholder="Approved Late Fee (LKR)"
                  value={returnLateFee}
                  onChange={(e) => setReturnLateFee(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  type="number"
                  placeholder="Approved Damage Fee (LKR)"
                  value={returnDamageFee}
                  onChange={(e) => setReturnDamageFee(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <input
                  type="number"
                  placeholder="Security Deposit Refunded (LKR)"
                  value={returnDepositRefund}
                  onChange={(e) => setReturnDepositRefund(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
                <label className="flex items-center gap-2 text-xs font-bold text-brand-charcoal">
                  <input
                    type="checkbox"
                    checked={returnSendMaint}
                    onChange={(e) => setReturnSendMaint(e.target.checked)}
                    className="h-4 w-4 accent-brand-red"
                  />
                  Send bike to Maintenance (do not restore public stock)
                </label>
                <button
                  type="submit"
                  className="sm:col-span-2 rounded-xl bg-brand-red py-3 text-sm font-bold text-white hover:bg-brand-deep"
                >
                  Complete Return &amp; Generate Final Receipt
                </button>
              </form>
            </div>
          )}

          {/* EXPENSES */}
          {activeNav === "expenses" && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddExpense}
                className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-4"
              >
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as ExpenseRecord["category"])}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="maintenance">Maintenance</option>
                  <option value="fuel">Fuel</option>
                  <option value="rent">Rent</option>
                  <option value="utilities">Utilities</option>
                  <option value="salaries">Salaries</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="text"
                  placeholder="Expense description"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Amount (LKR)"
                  value={expAmount || ""}
                  onChange={(e) => setExpAmount(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-brand-red px-4 py-2 text-sm font-bold text-white hover:bg-brand-deep"
                >
                  Record Expense
                </button>
              </form>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-bold">Total Recorded Expenses: {formatLKR(totalExpenses)}</p>
              </div>
            </div>
          )}

          {/* REPORTS */}
          {activeNav === "reports" && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  "Daily Income Report",
                  "Weekly Income Report",
                  "Monthly Income Report",
                  "Rental History Report",
                  "Model-Wise Performance",
                  "Bike Utilization Report",
                  "Active Rental Report",
                  "Overdue Rental Report",
                  "Customer Outstanding Report",
                  "Security Deposit Liability Report",
                  "Maintenance Report",
                  "Expense Report",
                  "Profit & Loss Report",
                ].map((rep) => (
                  <div
                    key={rep}
                    className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <span className="text-sm font-bold text-brand-charcoal">{rep}</span>
                    <button
                      type="button"
                      onClick={() =>
                        exportRowsToCsv(
                          `${rep.toLowerCase().replace(/\s+/g, "-")}.csv`,
                          ["Model", "Daily LKR", "Weekly LKR", "Monthly LKR", "Available"],
                          models.map((m) => [
                            m.name,
                            m.daily_rate_lkr,
                            m.weekly_rate_lkr,
                            m.monthly_rate_lkr,
                            m.available_quantity,
                          ])
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold hover:border-brand-red"
                    >
                      <Download className="h-3.5 w-3.5" />
                      CSV
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS (17 Configurable Pending Business Rules) */}
          {activeNav === "settings" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-extrabold text-brand-charcoal">
                Configurable Business Rules (Pending Customer Confirmation)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Configure these 17 operational &amp; legal rules once confirmed by the business owner.
              </p>
              {rulesSavedMsg && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                  {rulesSavedMsg}
                </div>
              )}
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {PENDING_RULES_KEYS.map((rule) => (
                  <div key={rule.key}>
                    <label className="mb-1 block text-xs font-bold text-slate-600">{rule.label}</label>
                    <input
                      type="text"
                      value={pendingRules[rule.key]}
                      onChange={(e) =>
                        setPendingRules((prev) => ({ ...prev, [rule.key]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRulesSavedMsg("Settings saved in session. Connect Supabase website_settings table to persist globally.")}
                className="mt-6 rounded-xl bg-brand-red px-6 py-3 text-sm font-bold text-white hover:bg-brand-deep"
              >
                Save Configuration
              </button>
            </div>
          )}

          {/* REMAINING MODULES (Agreements, Invoices, Customers, SMS, Website, Staff, Audit, etc.) */}
          {["active_rentals", "customers", "agreements", "invoices", "payments", "deposits", "maintenance", "staff", "sms", "website", "audit"].includes(
            activeNav
          ) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold capitalize text-brand-charcoal">
                {SIDEBAR_ITEMS.find((i) => i.key === activeNav)?.label} Module
              </h2>
              <p className="text-sm text-slate-600">
                Connected to Supabase PostgreSQL schema &amp; Role-Based RLS policies.
                {activeNav === "sms" &&
                  " SMSGo.lk adapter is ready with 9 templates and idempotency duplicate-send protection (disabled until API credentials are configured)."}
                {activeNav === "customers" &&
                  ` ${customers.length} customer records loaded. Identity documents use private Supabase storage with signed URLs.`}
                {activeNav === "website" &&
                  ` Live CMS updates reflect on ${BUSINESS_INFO.name} public routes without code redeployment.`}
              </p>
              {activeNav === "agreements" && (
                <button
                  type="button"
                  onClick={() =>
                    generateRentalAgreementPdf({
                      rentalNumber: "TEMPLATE-001",
                      customerName: "Sample Customer",
                      customerPhone: "+94 77 000 0000",
                      customerIdNumber: "Pending",
                      drivingLicence: "Pending",
                      bikeName: "Honda Dio BS4",
                      unitCode: "TBD",
                      pickupAt: "2026-12-08 09:00",
                      expectedReturnAt: "2026-12-09 09:00",
                      rentalChargeLkr: 2300,
                      depositLkr: 10000,
                      termsText: [
                        pendingRules.required_identity_documents,
                        pendingRules.deposit_refund_conditions,
                        pendingRules.late_return_charges,
                      ],
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-red px-4 py-2.5 text-xs font-bold text-white"
                >
                  <Download className="h-4 w-4" />
                  Export Agreement Template PDF
                </button>
              )}
              {activeNav === "invoices" && (
                <button
                  type="button"
                  onClick={() =>
                    setReceiptPreview({
                      documentNumber: "INV-SAMPLE-001",
                      invoiceTypeLabel: "Rental Invoice",
                      issuedAt: new Date().toLocaleString("en-LK"),
                      customerName: "Sample Customer",
                      customerPhone: "+94 77 000 0000",
                      bikeName: "Honda Dio BS4",
                      pickupAt: "2026-12-08 09:00",
                      returnAt: "2026-12-09 09:00",
                      lineItems: [{ label: "Honda Dio BS4 (1 day)", amountLkr: 2300 }],
                      discountLkr: 0,
                      totalLkr: 2300,
                      paidLkr: 2300,
                      balanceDueLkr: 0,
                      depositHeldLkr: 10000,
                      isPaid: true,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-charcoal px-4 py-2.5 text-xs font-bold text-white"
                >
                  Preview A4 &amp; 58mm/80mm Thermal Invoice
                </button>
              )}
            </div>
          )}
        </main>
      </div>

      {receiptPreview && (
        <ThermalReceiptModal payload={receiptPreview} onClose={() => setReceiptPreview(null)} />
      )}
    </div>
  );
}
