"use client";

import { useMemo, useState } from "react";
import { Search, UserPlus, CheckCircle2, Printer, FileText, ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { PublicBikeModel, RentalPlan, PaymentMethod } from "@/types/database";
import { APPROVED_BIKE_CATALOGUE } from "@/lib/constants/catalogue";
import { calculateRentalQuote } from "@/lib/pricing";
import { formatLKR } from "@/lib/utils";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { ThermalReceiptModal } from "@/components/admin/ThermalReceiptModal";
import { generateRentalAgreementPdf, type InvoicePdfPayload } from "@/lib/pdf/generator";

interface PosCustomer {
  id: string;
  full_name: string;
  phone: string;
  id_number: string;
  driving_licence_no: string;
}

export function PosTerminal() {
  const [bikes, setBikes] = useState<PublicBikeModel[]>(APPROVED_BIKE_CATALOGUE);
  const [phoneQuery, setPhoneQuery] = useState("");
  const [customer, setCustomer] = useState<PosCustomer>({
    id: "",
    full_name: "",
    phone: "",
    id_number: "",
    driving_licence_no: "",
  });

  const [selectedBikeId, setSelectedBikeId] = useState(APPROVED_BIKE_CATALOGUE[0].id);
  const [plan, setPlan] = useState<RentalPlan>("daily");
  const nowIso = useMemo(() => new Date().toISOString().slice(0, 16), []);
  const tomorrowIso = useMemo(
    () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    []
  );
  const [pickupAt, setPickupAt] = useState(nowIso);
  const [returnAt, setReturnAt] = useState(tomorrowIso);
  const [discountLkr, setDiscountLkr] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [paidAmountLkr, setPaidAmountLkr] = useState<number | "">("");
  const [mileage, setMileage] = useState(0);
  const [fuelLevel, setFuelLevel] = useState("Half");
  const [agreementSigned, setAgreementSigned] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receiptPayload, setReceiptPayload] = useState<InvoicePdfPayload | null>(null);

  const selectedBike = bikes.find((b) => b.id === selectedBikeId) || bikes[0];
  const quote = calculateRentalQuote(selectedBike, plan, pickupAt, returnAt);
  const netRental = Math.max(0, quote.estimatedRentalLkr - discountLkr);
  const effectivePaid = paidAmountLkr === "" ? netRental : Number(paidAmountLkr);
  const balanceDue = Math.max(0, netRental - effectivePaid);

  async function lookupCustomerByPhone() {
    if (!phoneQuery.trim()) return;
    if (!isSupabaseConfigured()) {
      setCustomer((prev) => ({ ...prev, phone: phoneQuery.trim() }));
      setStatusMsg("Offline preview mode: Enter customer details to proceed.");
      return;
    }
    const supabase = createClient();
    const { data } = await supabase
      .from("customers")
      .select("id, full_name, phone, id_number, driving_licence_no")
      .eq("phone", phoneQuery.trim())
      .maybeSingle();

    if (data) {
      setCustomer({
        id: data.id,
        full_name: data.full_name,
        phone: data.phone,
        id_number: data.id_number || "",
        driving_licence_no: data.driving_licence_no || "",
      });
      setStatusMsg(`Loaded existing customer: ${data.full_name}`);
    } else {
      setCustomer({
        id: "",
        full_name: "",
        phone: phoneQuery.trim(),
        id_number: "",
        driving_licence_no: "",
      });
      setStatusMsg("No existing customer found. Fill details below to register.");
    }
  }

  async function handleConfirmHandover() {
    if (!customer.full_name || !customer.phone) {
      setStatusMsg("Customer name and phone are required.");
      return;
    }
    if (selectedBike.available_quantity <= 0) {
      setStatusMsg("Selected bike model is currently unavailable.");
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    const rentalRef = `RNT-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        let custId = customer.id;
        if (!custId) {
          const { data: newCust, error: custErr } = await supabase
            .from("customers")
            .upsert(
              {
                full_name: customer.full_name,
                phone: customer.phone,
                id_number: customer.id_number,
                driving_licence_no: customer.driving_licence_no,
              },
              { onConflict: "phone" }
            )
            .select("id")
            .single();
          if (custErr || !newCust) throw new Error(custErr?.message || "Customer save failed");
          custId = newCust.id;
        }

        const { data: rental, error: rpcErr } = await supabase.rpc("pos_checkout_rental", {
          p_customer_id: custId,
          p_model_id: selectedBike.id,
          p_unit_id: null,
          p_booking_id: null,
          p_rental_plan: plan,
          p_pickup_at: new Date(pickupAt).toISOString(),
          p_expected_return_at: new Date(returnAt).toISOString(),
          p_rental_charge_lkr: quote.estimatedRentalLkr,
          p_discount_lkr: discountLkr,
          p_security_deposit_lkr: quote.securityDepositLkr,
          p_initial_rental_payment_lkr: effectivePaid,
          p_payment_method: paymentMethod,
          p_pickup_mileage: mileage,
          p_pickup_fuel_level: fuelLevel,
          p_agreement_signed: agreementSigned,
        });

        if (rpcErr) throw new Error(rpcErr.message);
        setStatusMsg(`Handover confirmed! Rental ${rental.rental_number} created and availability updated.`);
      } else {
        setStatusMsg(`Preview Handover Confirmed (${rentalRef}) — Connect Supabase for live DB persistence.`);
      }

      // Update local state availability immediately
      setBikes((prev) =>
        prev.map((b) =>
          b.id === selectedBike.id
            ? { ...b, available_quantity: Math.max(0, b.available_quantity - 1) }
            : b
        )
      );

      setReceiptPayload({
        documentNumber: `INV-${rentalRef}`,
        invoiceTypeLabel: balanceDue === 0 ? "Full Payment Rental Invoice" : "Advance / Partial Rental Invoice",
        issuedAt: new Date().toLocaleString("en-LK", { timeZone: "Asia/Colombo" }),
        customerName: customer.full_name,
        customerPhone: customer.phone,
        bikeName: selectedBike.name,
        rentalNumber: rentalRef,
        pickupAt,
        returnAt,
        lineItems: [
          {
            label: `${selectedBike.name} (${quote.unitsCount} ${quote.unitLabel} @ ${plan})`,
            amountLkr: quote.estimatedRentalLkr,
          },
          { label: "1x Safety Helmet", amountLkr: 0 },
        ],
        discountLkr,
        totalLkr: netRental,
        paidLkr: effectivePaid,
        balanceDueLkr: balanceDue,
        depositHeldLkr: quote.securityDepositLkr,
        isPaid: balanceDue === 0,
      });
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Handover failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-surface">
      <header className="border-b border-slate-200 bg-brand-charcoal px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="rounded-lg bg-slate-800 p-2 hover:bg-slate-700">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-base font-extrabold sm:text-lg">
                Sri Lanka Bike Rentals — Touch POS
              </h1>
              <p className="text-[11px] text-slate-400">
                Fast Cashier Handover &bull; Atomic Availability Sync
              </p>
            </div>
          </div>
          <span className="rounded-full bg-brand-red px-3 py-1 text-xs font-bold">CASHIER MODE</span>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 p-4 sm:p-6 lg:grid-cols-3">
        {/* Left 2 Columns: Customer + Bike Selection */}
        <div className="space-y-6 lg:col-span-2">
          {statusMsg && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm font-semibold text-brand-charcoal shadow-sm">
              {statusMsg}
            </div>
          )}

          {/* Step 1: Customer */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-charcoal">
                1. Customer Lookup / Quick Register
              </h2>
              <UserPlus className="h-4 w-4 text-brand-red" />
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="tel"
                value={phoneQuery}
                onChange={(e) => setPhoneQuery(e.target.value)}
                placeholder="Search by phone (+94 77 ...)"
                className="flex-1 rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={lookupCustomerByPhone}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-charcoal px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
              >
                <Search className="h-4 w-4" />
                Find
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Full Name *"
                value={customer.full_name}
                onChange={(e) => setCustomer({ ...customer, full_name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                placeholder="Phone Number *"
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="NIC or Passport No *"
                value={customer.id_number}
                onChange={(e) => setCustomer({ ...customer, id_number: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Driving Licence No *"
                value={customer.driving_licence_no}
                onChange={(e) => setCustomer({ ...customer, driving_licence_no: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </section>

          {/* Step 2: Touch Bike Grid */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-charcoal">
              2. Select Available Bike
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {bikes.map((b) => {
                const active = b.id === selectedBikeId;
                const avail = b.available_quantity > 0;
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={!avail}
                    onClick={() => setSelectedBikeId(b.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-brand-red bg-red-50/70 ring-2 ring-brand-red"
                        : avail
                        ? "border-slate-200 bg-white hover:border-slate-400"
                        : "cursor-not-allowed border-slate-100 bg-slate-100 opacity-50"
                    }`}
                  >
                    <p className="text-xs font-extrabold text-brand-charcoal">{b.name}</p>
                    <p className="mt-1 text-[11px] font-semibold text-brand-red">
                      {formatLKR(b.daily_rate_lkr)}/d
                    </p>
                    <p className="mt-1 text-[10px] font-bold text-slate-500">
                      {avail ? `${b.available_quantity} Available` : "Unavailable"}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Dates & Handover Condition */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-brand-charcoal">
              3. Rental Plan &amp; Handover Condition
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">Plan</label>
                <select
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as RentalPlan)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">Pickup</label>
                <input
                  type="datetime-local"
                  value={pickupAt}
                  onChange={(e) => setPickupAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">Return</label>
                <input
                  type="datetime-local"
                  value={returnAt}
                  onChange={(e) => setReturnAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">Pickup Mileage (km)</label>
                <input
                  type="number"
                  value={mileage}
                  onChange={(e) => setMileage(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-500">Fuel Level</label>
                <select
                  value={fuelLevel}
                  onChange={(e) => setFuelLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                >
                  <option>Empty</option>
                  <option>Quarter</option>
                  <option>Half</option>
                  <option>Three-Quarter</option>
                  <option>Full</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-brand-charcoal">
                  <input
                    type="checkbox"
                    checked={agreementSigned}
                    onChange={(e) => setAgreementSigned(e.target.checked)}
                    className="h-4 w-4 accent-brand-red"
                  />
                  Agreement Signed (1 Free Helmet)
                </label>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Payment & Checkout */}
        <aside className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-brand-charcoal">Checkout Summary</h2>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Rental ({quote.unitsCount} {quote.unitLabel})</span>
              <span className="font-bold">{formatLKR(quote.estimatedRentalLkr)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600">Approved Discount</span>
              <input
                type="number"
                min={0}
                value={discountLkr}
                onChange={(e) => setDiscountLkr(Math.max(0, Number(e.target.value)))}
                className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-right text-sm font-semibold"
              />
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold">
              <span>Net Rental Charge</span>
              <span>{formatLKR(netRental)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Refundable Deposit (Liability)</span>
              <span className="font-bold text-brand-charcoal">{formatLKR(quote.securityDepositLkr)}</span>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3 py-2.5 text-sm font-semibold"
              >
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase text-slate-500">
                Rental Amount Paid Now (LKR)
              </label>
              <input
                type="number"
                placeholder={String(netRental)}
                value={paidAmountLkr}
                onChange={(e) => setPaidAmountLkr(e.target.value === "" ? "" : Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold"
              />
              <p className="mt-1 text-xs text-slate-500">
                Outstanding Balance: <strong className="text-brand-red">{formatLKR(balanceDue)}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmHandover}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-red py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-deep disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "Processing Handover..." : "Confirm Bike Handover"}
          </button>

          <button
            type="button"
            onClick={() =>
              generateRentalAgreementPdf({
                rentalNumber: "PREVIEW",
                customerName: customer.full_name || "Customer",
                customerPhone: customer.phone || "-",
                customerIdNumber: customer.id_number || "-",
                drivingLicence: customer.driving_licence_no || "-",
                bikeName: selectedBike.name,
                unitCode: "TBD",
                pickupAt,
                expectedReturnAt: returnAt,
                rentalChargeLkr: netRental,
                depositLkr: quote.securityDepositLkr,
                termsText: [
                  "One safety-checked helmet is included free of charge.",
                  "Refundable security deposit is held as liability and returned upon satisfactory inspection.",
                  "Late return or damage charges require staff inspection and approval.",
                ],
              })
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 py-2.5 text-xs font-bold text-brand-charcoal hover:bg-slate-50"
          >
            <FileText className="h-4 w-4" />
            Download Rental Agreement PDF
          </button>

          {receiptPayload && (
            <button
              type="button"
              onClick={() => setReceiptPayload({ ...receiptPayload })}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-charcoal py-2.5 text-xs font-bold text-white"
            >
              <Printer className="h-4 w-4" />
              Re-open Receipt / Thermal Print
            </button>
          )}
        </aside>
      </div>

      {receiptPayload && (
        <ThermalReceiptModal payload={receiptPayload} onClose={() => setReceiptPayload(null)} />
      )}
    </div>
  );
}
