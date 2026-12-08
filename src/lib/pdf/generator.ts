import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { BUSINESS_INFO } from "@/lib/constants/business";
import { formatLKR } from "@/lib/utils";

export interface InvoicePdfPayload {
  documentNumber: string;
  invoiceTypeLabel: string;
  issuedAt: string;
  customerName: string;
  customerPhone: string;
  bikeName: string;
  rentalNumber?: string;
  pickupAt: string;
  returnAt: string;
  lineItems: Array<{ label: string; amountLkr: number }>;
  discountLkr: number;
  totalLkr: number;
  paidLkr: number;
  balanceDueLkr: number;
  depositHeldLkr: number;
  isPaid: boolean;
}

export function generateInvoiceA4Pdf(payload: InvoicePdfPayload): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Header band
  doc.setFillColor(220, 38, 38);
  doc.rect(0, 0, 210, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(BUSINESS_INFO.name.toUpperCase(), 14, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(BUSINESS_INFO.address, 14, 19);
  doc.text(`Tel: ${BUSINESS_INFO.primaryPhone} / ${BUSINESS_INFO.secondaryPhone} | ${BUSINESS_INFO.email}`, 14, 24);

  // Document Meta
  doc.setTextColor(17, 24, 39);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(payload.invoiceTypeLabel.toUpperCase(), 14, 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Document No: ${payload.documentNumber}`, 14, 47);
  doc.text(`Issued: ${payload.issuedAt}`, 14, 52);
  if (payload.rentalNumber) {
    doc.text(`Rental Ref: ${payload.rentalNumber}`, 14, 57);
  }

  doc.text(`Customer: ${payload.customerName}`, 120, 47);
  doc.text(`Phone: ${payload.customerPhone}`, 120, 52);
  doc.text(`Bike: ${payload.bikeName}`, 120, 57);

  // PAID Watermark
  if (payload.isPaid && payload.balanceDueLkr <= 0) {
    doc.saveGraphicsState();
    doc.setTextColor(220, 38, 38);
    doc.setFontSize(54);
    doc.setFont("helvetica", "bold");
    doc.text("PAID", 105, 150, { align: "center", angle: 30 });
    doc.restoreGraphicsState();
  }

  const rows = payload.lineItems.map((item) => [item.label, formatLKR(item.amountLkr)]);
  if (payload.discountLkr > 0) {
    rows.push(["Approved Discount", `- ${formatLKR(payload.discountLkr)}`]);
  }

  autoTable(doc, {
    startY: 66,
    head: [["Description", "Amount (LKR)"]],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: [17, 24, 39], textColor: 255 },
    columnStyles: { 1: { halign: "right" } },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`Total Rental Charges: ${formatLKR(payload.totalLkr)}`, 196, finalY + 12, { align: "right" });
  doc.text(`Amount Paid: ${formatLKR(payload.paidLkr)}`, 196, finalY + 18, { align: "right" });
  doc.text(`Balance Due: ${formatLKR(payload.balanceDueLkr)}`, 196, finalY + 24, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Refundable Security Deposit Held (Liability): ${formatLKR(payload.depositHeldLkr)}`,
    14,
    finalY + 34
  );
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Note: Refundable security deposits are held as customer liability and refunded upon satisfactory return inspection.",
    14,
    finalY + 41
  );

  doc.save(`${payload.documentNumber}.pdf`);
}

export function generateRentalAgreementPdf(params: {
  rentalNumber: string;
  customerName: string;
  customerPhone: string;
  customerIdNumber: string;
  drivingLicence: string;
  bikeName: string;
  unitCode: string;
  pickupAt: string;
  expectedReturnAt: string;
  rentalChargeLkr: number;
  depositLkr: number;
  termsText: string[];
}): void {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  doc.setFillColor(17, 24, 39);
  doc.rect(0, 0, 210, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(`${BUSINESS_INFO.name.toUpperCase()} — RENTAL AGREEMENT`, 14, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`${BUSINESS_INFO.address} | ${BUSINESS_INFO.primaryPhone}`, 14, 19);

  doc.setTextColor(17, 24, 39);
  doc.setFontSize(10);
  doc.text(`Agreement / Rental Ref: ${params.rentalNumber}`, 14, 36);
  doc.text(`Customer: ${params.customerName} (${params.customerPhone})`, 14, 42);
  doc.text(`NIC / Passport: ${params.customerIdNumber} | Licence: ${params.drivingLicence}`, 14, 48);
  doc.text(`Vehicle: ${params.bikeName} (Internal Unit: ${params.unitCode})`, 14, 54);
  doc.text(`Pickup: ${params.pickupAt}  |  Scheduled Return: ${params.expectedReturnAt}`, 14, 60);
  doc.text(
    `Rental Charge: ${formatLKR(params.rentalChargeLkr)}  |  Refundable Deposit: ${formatLKR(params.depositLkr)}  |  1 Free Helmet Included`,
    14,
    66
  );

  doc.setFont("helvetica", "bold");
  doc.text("Approved Terms & Conditions (Configurable):", 14, 76);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  let y = 82;
  params.termsText.forEach((line, idx) => {
    const wrapped = doc.splitTextToSize(`${idx + 1}. ${line}`, 182);
    doc.text(wrapped, 14, y);
    y += wrapped.length * 4.8 + 2;
  });

  const sigY = Math.max(y + 18, 240);
  doc.line(14, sigY, 88, sigY);
  doc.line(122, sigY, 196, sigY);
  doc.setFontSize(9);
  doc.text("Customer Signature & Date", 14, sigY + 6);
  doc.text("Authorized Staff Signature & Date", 122, sigY + 6);

  doc.save(`Agreement-${params.rentalNumber}.pdf`);
}

export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
