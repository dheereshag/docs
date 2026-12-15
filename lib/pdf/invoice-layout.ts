import type { jsPDF } from "jspdf";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";

const DISCLAIMER_LINES = [
  "FX rate is provided by a third party FX application.",
  "No VAT or other taxes are levied in this invoice.",
  "Contractor is solely liable for payment of local taxes.",
  "Contractor is solely liable for compliance with local labor and social security laws.",
  "Ontop Holdings Inc. is authorized to invoice on behalf of Ontop IC Operations LLC as affiliates and part of the same corporate group.",
  "This document is intended for internal use within Ontop processes and does not constitute a valid equivalent to local and electronic invoices.",
];

export function drawInvoiceHeaderAndParties(params: {
  doc: jsPDF;
  settings: InvoiceSettingsDTO;
  slip: InvoiceSlipDTO;
  marginX: number;
  contentWidth: number;
}): number {
  const { doc, settings, slip, marginX, contentWidth } = params;
  let y = 58;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(123, 128, 134);
  doc.text("I N V O I C E", marginX, y);
  y += 42;

  const col1X = marginX;
  const col2X = marginX + contentWidth * 0.39;
  const col3X = marginX + contentWidth * 0.68;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text("Seller", col1X, y);
  doc.text("Buyer", col2X, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);

  let sellerY = y + 15;
  const sellerLines = [
    settings.candidate.fullName,
    settings.candidate.addressLine1,
    `${settings.candidate.city}, ${settings.candidate.pinCode}`,
    `Tax ID: ${settings.candidate.taxId}`,
  ];
  for (const line of sellerLines) {
    doc.text(line, col1X, sellerY);
    sellerY += 13;
  }

  let buyerY = y + 15;
  const buyerLines = [
    settings.buyerCompany,
    ...doc.splitTextToSize(settings.buyerAddress, contentWidth * 0.27),
    `Tax ID: ${settings.buyerTaxId}`,
  ];
  for (const line of buyerLines) {
    doc.text(line, col2X, buyerY);
    buyerY += 13;
  }

  let metaY = y;
  const metaRows: Array<[string, string]> = [
    ["No.", slip.invoiceNo],
    ["Issue Date:", slip.issueDate],
    ["Due Date:", slip.dueDate],
  ];
  for (const [label, value] of metaRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(label, col3X, metaY);
    const labelW = doc.getTextWidth(label) + 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(85, 85, 85);
    doc.text(value, col3X + labelW, metaY);
    metaY += 14;
  }

  return Math.max(sellerY, buyerY, metaY) + 26;
}

export function drawInvoiceFooterAndDisclaimer(params: {
  doc: jsPDF;
  companyAddress: string;
  marginX: number;
  pageWidth: number;
  pageHeight: number;
  contentWidth: number;
}): void {
  const { doc, companyAddress, marginX, pageWidth, pageHeight, contentWidth } = params;
  const footerStartY = pageHeight - 115;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Disclaimer", marginX, footerStartY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(17, 17, 17);
  let dy = footerStartY + 11;
  for (const line of DISCLAIMER_LINES) {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, marginX, dy);
    dy += wrapped.length * 8.5;
  }

  doc.setFontSize(6.5);
  doc.text(companyAddress, pageWidth / 2, pageHeight - 28, { align: "center" });
}
