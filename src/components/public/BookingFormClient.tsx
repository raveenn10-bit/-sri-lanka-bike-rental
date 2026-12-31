"use client";
import { ALL_PLANS, PLAN_INFO, kmLabel, type PlanKms } from "@/lib/planInfo";
import Link from "next/link";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MessageCircle, ShieldCheck, AlertCircle } from "lucide-react";
import type { PublicBikeModel, RentalPlan } from "@/types/database";
import { bookingRequestSchema, type BookingRequestInput } from "@/lib/validations/booking";
import { buildWhatsAppBookingUrl, calculateRentalQuote } from "@/lib/pricing";
import { formatLKR } from "@/lib/utils";
import { Usd, FxNote } from "./Usd";
import { track } from "@/lib/track";
import { RentalRequirements } from "./RentalRequirements";

// Sri Lanka time (UTC+05:30, no DST) — works the same on any visitor device/timezone.
const SL_OFFSET_MS = 330 * 60 * 1000;
const PLAN_DAYS: Record<string, number> = { daily: 1, weekly: 7, monthly: 30 };

/** Format an instant as "YYYY-MM-DDTHH:mm" in Sri Lanka time (for datetime-local inputs). */
function toSLInput(ms: number) {
  return new Date(ms + SL_OFFSET_MS).toISOString().slice(0, 16);
}
/** Parse a datetime-local value as Sri Lanka time. */
function fromSLInput(v: string) {
  return new Date(`${v}:00+05:30`).getTime();
}

function defaultDates(plan: string) {
  // Next full hour at least 2h from now, kept within 8:00–18:00 Sri Lanka time.
  const now = Date.now();
  const sl = new Date(now + SL_OFFSET_MS + 2 * 60 * 60 * 1000);
  sl.setUTCMinutes(0, 0, 0);
  sl.setUTCHours(sl.getUTCHours() + 1);
  if (sl.getUTCHours() < 8) sl.setUTCHours(9);
  else if (sl.getUTCHours() > 18) { sl.setUTCDate(sl.getUTCDate() + 1); sl.setUTCHours(9); }
  const pickupMs = sl.getTime() - SL_OFFSET_MS;
  const days = PLAN_DAYS[plan] ?? 1;
  return { pickup: toSLInput(pickupMs), ret: toSLInput(pickupMs + days * 86400000) };
}

export function BookingFormClient({
  bikes,
  initialSlug,
  initialPlan = "daily",
  initialLocations,
  plans = ALL_PLANS,
  helmetRate,
  kms,
}: {
  bikes: PublicBikeModel[];
  initialSlug?: string;
  initialPlan?: RentalPlan;
  initialLocations?: { id: string; name: string; pickup_charge_lkr: number; dropoff_charge_lkr: number }[];
  plans?: RentalPlan[];
  helmetRate: number;
  kms: PlanKms;
}) {
  const defaults = useMemo(() => defaultDates(initialPlan), [initialPlan]);
  const initialBike =
    bikes.find((b) => b.slug === initialSlug) ||
    bikes[0];

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    booking_number: string;
    bike_name: string;
    status: string;
    estimated_rental_lkr: number;
    security_deposit_lkr: number;
    total_estimated_lkr: number;
  } | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingRequestInput>({
    resolver: zodResolver(bookingRequestSchema),
    defaultValues: {
      model_id: initialBike?.id || "",
      rental_plan: initialPlan,
      pickup_at: defaults.pickup,
      return_at: defaults.ret,
      customer_name: "",
      customer_type: "local",
      pickup_location: "office",
      dropoff_location: "office",
      customer_phone: "",
      customer_email: "",
      additional_requirements: "",
    },
  });

  const watchedModelId = watch("model_id");
  const watchedPlan = watch("rental_plan");
  const watchedPickup = watch("pickup_at");
  const watchedReturn = watch("return_at");
  const watchedName = watch("customer_name");

  // Auto-set return date when plan or pickup changes (daily +1, weekly +7, monthly +30 days).
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    if (!watchedPickup) return;
    const start = fromSLInput(watchedPickup);
    if (Number.isNaN(start)) return;
    const days = PLAN_DAYS[watchedPlan] ?? 1;
    setValue("return_at", toSLInput(start + days * 86400000), { shouldValidate: true });
  }, [watchedPlan, watchedPickup, setValue]);
  const watchedPhone = watch("customer_phone");
  const [locations, setLocations] = useState<{ id: string; name: string; pickup_charge_lkr: number; dropoff_charge_lkr: number }[]>(initialLocations?.length ? initialLocations : [{ id: "office", name: "Our office (Pannipitiya)", pickup_charge_lkr: 0, dropoff_charge_lkr: 0 }]);
  useEffect(() => { fetch("/api/locations").then((r) => r.json()).then((d) => d.locations?.length && setLocations(d.locations)).catch(() => null); }, []);
  const wPick = watch("pickup_location"), wDrop = watch("dropoff_location");
  const ctype = watch("customer_type");
  const locCharge = (locations.find((l) => l.id === wPick)?.pickup_charge_lkr || 0) + (locations.find((l) => l.id === wDrop)?.dropoff_charge_lkr || 0);
  const watchedNotes = watch("additional_requirements");

  // Free bikes for the customer's dates (confirmed bookings + rentals already hold bikes)
  const [free, setFree] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    if (!watchedPickup || !watchedReturn) return;
    const t = setTimeout(() => fetch(`/api/availability?from=${encodeURIComponent(watchedPickup)}&to=${encodeURIComponent(watchedReturn)}`).then((r) => r.json())
      .then((d) => setFree(Object.fromEntries((d.models || []).map((m: { id: string; free: number }) => [m.id, m.free])))).catch(() => setFree(null)), 300);
    return () => clearTimeout(t);
  }, [watchedPickup, watchedReturn]);
  const freeOf = (id: string) => (free ? free[id] ?? 0 : null);

  // Phone verification → instant confirmed booking
  const [otp, setOtp] = useState<{ id: string; code: string; stage: "code" | "fallback"; note?: string } | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  async function startVerify() {
    setSubmitError(null); setOtpBusy(true);
    const r = await fetch("/api/booking-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "send", phone: getValues("customer_phone") }) });
    const d = await r.json(); setOtpBusy(false);
    if (!r.ok) { setSubmitError(d.error); return; }
    setOtp({ id: d.id, code: "", stage: d.warn ? "fallback" : "code", note: d.warn });
  }
  async function verifyAndBook() {
    if (!otp) return;
    setOtpBusy(true); setSubmitError(null);
    const r = await fetch("/api/booking-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "verify", id: otp.id, code: otp.code }) });
    const d = await r.json(); setOtpBusy(false);
    if (!r.ok) { setSubmitError(d.error); return; }
    await send(getValues(), otp.id);
  }

  const selectedBike = bikes.find((b) => b.id === watchedModelId) || initialBike;
  const quote = selectedBike
    ? calculateRentalQuote(selectedBike, watchedPlan, watchedPickup, watchedReturn)
    : null;

  const whatsappHref =
    selectedBike && quote
      ? buildWhatsAppBookingUrl({
          bikeName: selectedBike.name,
          plan: watchedPlan,
          pickupAt: watchedPickup,
          returnAt: watchedReturn,
          customerName: watchedName,
          customerPhone: watchedPhone,
          estimatedRentalLkr: quote.estimatedRentalLkr,
          depositLkr: quote.securityDepositLkr,
          bookingNumber: confirmedBooking?.booking_number,
          notes: watchedNotes,
        })
      : "#";

  async function onSubmit() { await startVerify(); }
  async function send(values: BookingRequestInput, otpId?: string) {
    setSubmitError(null); setOtpBusy(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, otp_id: otpId || "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Unable to submit booking request");
        setOtpBusy(false);
        return;
      }
      setOtp(null); setOtpBusy(false);
      track("booking_request", { plan: String(watch("rental_plan") || ""), bike: selectedBike?.slug ?? "" }, `booking:${data.booking.booking_number}`);
      setConfirmedBooking({
        booking_number: data.booking.booking_number,
        bike_name: data.bike_name || selectedBike?.name || "Bike",
        status: data.booking.status || "pending",
        estimated_rental_lkr: data.booking.estimated_rental_lkr,
        security_deposit_lkr: data.booking.security_deposit_lkr,
        total_estimated_lkr: data.booking.total_estimated_lkr,
      });
    } catch {
      setSubmitError("Network error while submitting booking request."); setOtpBusy(false);
    }
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
          <div>
            <h2 className="text-2xl font-extrabold text-brand-charcoal">
              {confirmedBooking.status === "approved" ? "Booking Confirmed — bike reserved" : "Booking Request Received"}
            </h2>
            <p className="text-sm text-slate-600">
              Reference: <span className="font-bold text-brand-red">{confirmedBooking.booking_number}</span>
            </p>
          </div>
        </div>

        {confirmedBooking.status === "approved" && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Your bike is reserved for your dates and a confirmation SMS has been sent. Keep your booking number — bring your documents on pickup day. Once confirmed, cancellations, refunds and changes are not permitted.</p>}
        <div className="mt-6 space-y-2.5 rounded-xl bg-brand-surface p-5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Bike Model</span>
            <span className="font-bold">{confirmedBooking.bike_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Status</span>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold uppercase text-amber-800">
              {confirmedBooking.status === "pending" ? "Request — we will confirm by phone" : "Confirmed ✓"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Estimated Rental</span>
            <span className="font-bold">{formatLKR(confirmedBooking.estimated_rental_lkr)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Refundable Deposit</span>
            <span className="font-bold">{formatLKR(confirmedBooking.security_deposit_lkr)}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold">
            <span>Total Estimated</span>
            <span className="text-brand-red">{formatLKR(confirmedBooking.total_estimated_lkr)}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            Send Details via WhatsApp
          </a>
          <Link href={`/my-booking?no=${confirmedBooking.booking_number}`} className="inline-flex flex-1 items-center justify-center rounded-xl bg-brand-charcoal px-5 py-3 text-sm font-bold text-white">View my booking</Link>
          <button
            type="button"
            onClick={() => setConfirmedBooking(null)}
            className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-brand-charcoal hover:bg-slate-50"
          >
            New Booking
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
      >
        {submitError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-brand-deep">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {submitError}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Select Bike Model
            </label>
            <select
              {...register("model_id")}
              className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm font-semibold text-brand-charcoal"
            >
              {bikes.map((b) => (
                <option key={b.id} value={b.id} disabled={freeOf(b.id) === 0}>
                  {b.name} ({freeOf(b.id) === null ? "checking…" : freeOf(b.id) ? `${freeOf(b.id)} free for your dates` : "Fully booked for these dates"})
                </option>
              ))}
            </select>
            {errors.model_id && <p className="mt-1 text-xs text-brand-red">{errors.model_id.message}</p>}
            {selectedBike && freeOf(selectedBike.id) === 0 && <p className="mt-1 text-xs font-bold text-brand-red">{selectedBike.name} is fully booked for these dates — choose another bike or change the dates.</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Rental Plan
            </label>
            <select
              {...register("rental_plan", { onChange: (e) => track("select_plan", { plan: e.target.value }) })}
              className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm font-semibold text-brand-charcoal"
            >
              {plans.map((p) => <option key={p} value={p}>{PLAN_INFO[p].label} Plan ({kmLabel(kms[p])})</option>)}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Pickup Date &amp; Time
            </label>
            <input
              type="datetime-local"
              {...register("pickup_at")}
              className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
            />
            {errors.pickup_at && <p className="mt-1 text-xs text-brand-red">{errors.pickup_at.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Return Date &amp; Time
            </label>
            <input
              type="datetime-local"
              {...register("return_at")}
              className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
            />
            {errors.return_at && <p className="mt-1 text-xs text-brand-red">{errors.return_at.message}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Full Name *
            </label>
            <input
              type="text"
              placeholder="Your full name"
              {...register("customer_name")}
              className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
            />
            {errors.customer_name && (
              <p className="mt-1 text-xs text-brand-red">{errors.customer_name.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
              Phone / WhatsApp Number *
            </label>
            <input
              type="tel"
              placeholder="+94 77 XXX XXXX"
              {...register("customer_phone")}
              className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
            />
            {errors.customer_phone && (
              <p className="mt-1 text-xs text-brand-red">{errors.customer_phone.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
            Email Address (Optional)
          </label>
          <input
            type="email"
            placeholder="you@example.com"
            {...register("customer_email")}
            className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
          />
          {errors.customer_email && (
            <p className="mt-1 text-xs text-brand-red">{errors.customer_email.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">I am a</label>
          <div className="grid grid-cols-2 gap-2">
            {([["local", "🇱🇰 Sri Lankan"], ["foreign", "🌍 Foreign tourist"]] as const).map(([v, l]) => (
              <label key={v} className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-bold ${ctype === v ? "border-brand-red bg-red-50 text-brand-red" : "border-slate-200 text-slate-600"}`}>
                <input type="radio" value={v} {...register("customer_type")} className="sr-only" />{l}</label>))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">{ctype === "foreign" ? "Bring your passport and a valid driving licence. No guarantor needed. Deposit LKR 30,000 or USD equivalent." : "Bring NIC, driving licence, guarantor NIC and a utility bill or paysheet. Deposit LKR 10,000."}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">📍 Pickup & drop-off</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["pickup_location", "dropoff_location"] as const).map((k) => {
              const v = k === "pickup_location" ? wPick : wDrop; const addr = k === "pickup_location" ? "pickup_address" : "dropoff_address";
              return (
                <div key={k}>
                  <label className="mb-1.5 block text-xs font-bold text-slate-600">{k === "pickup_location" ? "Where do you want to collect the bike?" : "Where will you return it?"}</label>
                  <select {...register(k)} className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-3 text-sm font-semibold">
                    {locations.map((l) => { const c = k === "pickup_location" ? l.pickup_charge_lkr : l.dropoff_charge_lkr; return <option key={l.id} value={l.id}>{l.name}{c ? ` (+${formatLKR(c)})` : " (free)"}</option>; })}
                    <option value="other">Other place — hotel / villa / address</option>
                  </select>
                  {v === "other" && <input {...register(addr)} placeholder="Hotel name or address" className="mt-2 w-full rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm" />}
                  {v === "other" && <p className="mt-1 text-[11px] text-amber-700">Our team will confirm availability and the delivery charge by phone or WhatsApp.</p>}
                </div>);
            })}
          </div>
        </div>
        <RentalRequirements compact />
        <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
          <input type="checkbox" required className="mt-0.5 h-4 w-4" />
          Once your booking is confirmed, cancellations, refunds and changes to the booking are not permitted.
        </label>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-600">
            Additional Requirements (Optional)
          </label>
          <textarea
            rows={3}
            placeholder="Extra helmet request, preferred pickup time, or questions..."
            {...register("additional_requirements")}
            className="w-full rounded-xl border border-slate-200 bg-brand-surface px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {otp ? (
            <div className="w-full space-y-2 rounded-xl border-2 border-emerald-300 bg-emerald-50 p-4">
              {otp.stage === "code" ? <>
                <p className="text-sm font-bold text-emerald-900">Enter the 6-digit code we sent to {getValues("customer_phone")}</p>
                <div className="flex gap-2">
                  <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp.code} onChange={(e) => setOtp({ ...otp, code: e.target.value.replace(/\D/g, "") })} className="w-full rounded-xl border px-3.5 py-3 text-center font-mono text-xl tracking-[0.4em]" />
                  <button type="button" disabled={otpBusy || otp.code.length !== 6} onClick={verifyAndBook} className="shrink-0 rounded-xl bg-emerald-600 px-5 font-bold text-white disabled:opacity-40">{otpBusy ? "…" : "Confirm"}</button>
                </div>
                <div className="flex justify-between text-xs"><button type="button" onClick={startVerify} disabled={otpBusy} className="font-semibold text-emerald-800 underline">Resend code</button>
                  <button type="button" onClick={() => setOtp(null)} className="font-semibold text-slate-500 underline">Change phone number</button></div>
              </> : <>
                <p className="text-sm font-bold text-amber-800">{otp.note}</p>
                <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setOtp(null)} className="rounded-xl border px-4 py-2.5 text-sm font-bold">Check phone number</button>
                  <button type="button" disabled={otpBusy} onClick={() => send(getValues())} className="rounded-xl bg-brand-red px-4 py-2.5 text-sm font-bold text-white">Send as booking request</button></div>
              </>}
            </div>
          ) : (
            <button
              type="submit"
              disabled={!plans.length || isSubmitting || otpBusy || !selectedBike || (!!selectedBike && freeOf(selectedBike.id) === 0)}
              className="flex-1 rounded-xl bg-brand-red px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {otpBusy ? "Sending code…" : "Verify phone & book now"}
            </button>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3.5 text-sm font-bold text-brand-charcoal transition hover:border-emerald-600 hover:text-emerald-700"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            Inquire via WhatsApp
          </a>
        </div>
      </form>

      {/* Live Cost Breakdown Sidebar */}
      <aside className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-brand-surface p-6">
        <h2 className="text-lg font-extrabold text-brand-charcoal">Booking Summary</h2>
        {selectedBike && quote ? (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Selected Model</span>
              <span className="font-bold text-brand-charcoal">{selectedBike.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Live Availability</span>
              <span className="font-bold text-emerald-700">
                {freeOf(selectedBike.id) !== 0
                  ? `${freeOf(selectedBike.id) ?? selectedBike.available_quantity} free for your dates`
                  : "Currently Unavailable"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">
                Duration ({quote.unitsCount} {quote.unitLabel})
              </span>
              <span className="font-semibold">{formatLKR(quote.unitRateLkr)} each</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3">
              <span className="text-slate-600">Estimated Rental</span>
              <span className="font-bold text-brand-charcoal">
                {formatLKR(quote.estimatedRentalLkr)} <Usd lkr={quote.estimatedRentalLkr} />
              </span>
            </div>
            {locCharge > 0 && <div className="flex justify-between"><span className="text-slate-600">Pickup / drop-off charge</span><span className="font-bold">{formatLKR(locCharge)} <Usd lkr={locCharge} /></span></div>}
            <div className="flex justify-between">
              <span className="text-slate-600">Refundable Security Deposit</span>
              <span className="font-bold text-brand-charcoal">
                {formatLKR(ctype === "foreign" ? 30000 : quote.securityDepositLkr)} <Usd lkr={ctype === "foreign" ? 30000 : quote.securityDepositLkr} /><span className="block text-[11px] font-normal text-slate-500">{ctype === "foreign" ? "Foreign customer deposit" : "Sri Lankan customer deposit"}</span>
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold">
              <span>Total Estimated</span>
              <span className="text-brand-red">{formatLKR(quote.totalEstimatedLkr + locCharge)} <Usd lkr={quote.totalEstimatedLkr + locCharge} /></span>
            </div>
            <FxNote />
            <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-bold text-brand-deep">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-red" />
              One Free Helmet Included Automatically
            </div>
            <p className="text-xs font-semibold text-slate-600">Extra helmet: {formatLKR(helmetRate)} per day</p>
            <p className="text-xs leading-relaxed text-slate-500">
              Online booking requests are reviewed by our staff to confirm unit allocation.
            </p>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
