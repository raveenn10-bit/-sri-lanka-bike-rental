"use client";

import { useState } from "react";
import { Printer, X, FileDown } from "lucide-react";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";
import { generateInvoiceA4Pdf, type InvoicePdfPayload } from "@/lib/pdf/generator";

export function ThermalReceiptModal({
  payload,
  onClose,
}: {
  payload: InvoicePdfPayload;
  onClose: () => void;
}) {
  const [widthMode, setWidthMode] = useState<"80mm" | "58mm">("80mm");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="no-print mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-base font-extrabold text-brand-charcoal">
            Receipt &amp; Print Preview
          </h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="no-print mb-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setWidthMode("58mm")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              widthMode === "58mm" ? "bg-brand-charcoal text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            58mm Thermal
          </button>
          <button
            type="button"
            onClick={() => setWidthMode("80mm")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              widthMode === "80mm" ? "bg-brand-charcoal text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            80mm Thermal
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-brand-red px-3.5 py-1.5 text-xs font-bold text-white hover:bg-brand-deep"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Thermal
          </button>
          <button
            type="button"
            onClick={() => generateInvoiceA4Pdf(payload)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-bold text-brand-charcoal hover:bg-slate-50"
          >
            <FileDown className="h-3.5 w-3.5" />
            A4 PDF
          </button>
        </div>

        {/* Printable Receipt Area */}
        <div
          className={`mx-auto border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-black ${
            widthMode === "58mm" ? "thermal-58mm max-w-[58mm]" : "thermal-80mm max-w-[80mm]"
          }`}
        >
          <div className="border-b border-dashed border-slate-400 pb-2 text-center">
            <p className="text-sm font-bold">{BUSINESS_INFO.name}</p>
            <p className="text-[10px]">{BUSINESS_INFO.address}</p>
            <p className="text-[10px]">{BUSINESS_INFO.primaryPhone}</p>
          </div>

          <div className="my-2 space-y-0.5 text-[11px]">
            <p className="font-bold uppercase">{payload.invoiceTypeLabel}</p>
            <p>Doc: {payload.documentNumber}</p>
            {payload.rentalNumber && <p>Ref: {payload.rentalNumber}</p>}
            <p>Date: {payload.issuedAt}</p>
            <p>Customer: {payload.customerName}</p>
            <p>Phone: {payload.customerPhone}</p>
            <p>Bike: {payload.bikeName}</p>
          </div>

          <div className="my-2 border-y border-dashed border-slate-400 py-2">
            {payload.lineItems.map((item) => (
              <div key={item.label} className="flex justify-between">
                <span>{item.label}</span>
                <span>{formatLKR(item.amountLkr)}</span>
              </div>
            ))}
            {payload.discountLkr > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{formatLKR(payload.discountLkr)}</span>
              </div>
            )}
          </div>

          <div className="space-y-1 text-[11px]">
            <div className="flex justify-between font-bold">
              <span>Total Charges</span>
              <span>{formatLKR(payload.totalLkr)}</span>
            </div>
            <div className="flex justify-between">
              <span>Paid</span>
              <span>{formatLKR(payload.paidLkr)}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>Balance Due</span>
              <span>{formatLKR(payload.balanceDueLkr)}</span>
            </div>
            <div className="flex justify-between border-t border-dashed border-slate-300 pt-1">
              <span>Deposit Held (Liability)</span>
              <span>{formatLKR(payload.depositHeldLkr)}</span>
            </div>
          </div>

          {payload.isPaid && payload.balanceDueLkr <= 0 && (
            <div className="mt-3 border border-black py-1 text-center font-bold tracking-widest">
              *** PAID IN FULL ***
            </div>
          )}

          <p className="mt-3 text-center text-[10px]">
            1 Free Helmet Included &bull; Thank you for riding with us!
          </p>
        </div>
      </div>
    </div>
  );
}
