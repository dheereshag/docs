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

function formatBuyerAddressLines(doc: jsPDF, buyerAddress: string, maxWidth: number): string[] {
  const commaIdx = buyerAddress.indexOf(",");
  if (commaIdx === -1) {
    return doc.splitTextToSize(buyerAddress, maxWidth);
  }
  const line1 = buyerAddress.slice(0, commaIdx).trim();
  const rest = buyerAddress.slice(commaIdx + 1).trim();
  return [line1, ...(rest ? (doc.splitTextToSize(rest, maxWidth) as string[]) : [])];
}

export function drawInvoiceHeaderAndParties(params: {
  doc: jsPDF;
  settings: InvoiceSettingsDTO;
  slip: InvoiceSlipDTO;
}): number {
  const { doc, settings, slip } = params;
  const sellerX = 55;
  const buyerX = 241;
  const metaX = 408;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(123, 128, 134);
  doc.text("I N V O I C E", 46, 58);

  const partyY = 92;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Seller", sellerX, partyY);
  doc.text("Buyer", buyerX, partyY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);

  let sellerY = partyY + 13;
  const sellerLines = [
    settings.candidate.fullName,
    settings.candidate.addressLine1,
    `${settings.candidate.city}, ${settings.candidate.pinCode}`,
    `Tax ID: ${settings.candidate.taxId}`,
  ];
  for (const line of sellerLines) {
    doc.text(line, sellerX, sellerY);
    sellerY += 12;
  }

  let buyerY = partyY + 13;
  const buyerLines = [
    settings.buyerCompany,
    ...formatBuyerAddressLines(doc, settings.buyerAddress, 152),
    `Tax ID:${settings.buyerTaxId}`,
  ];
  for (const line of buyerLines) {
    doc.text(line, buyerX, buyerY);
    buyerY += 12;
  }

  let metaY = partyY;
  const metaRows: Array<[string, string]> = [
    ["No.", slip.invoiceNo],
    ["Issue Date:", slip.issueDate],
    ["Due Date:", slip.dueDate],
  ];
  for (const [label, value] of metaRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(label, metaX, metaY);
    const labelW = doc.getTextWidth(label) + 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(85, 85, 85);
    doc.text(value, metaX + labelW, metaY);
    metaY += 12.5;
  }

  return Math.max(Math.max(sellerY, buyerY, metaY) + 25, 186);
}

export function drawInvoiceFooterAndDisclaimer(params: {
  doc: jsPDF;
  companyAddress: string;
  startY: number;
  pageWidth: number;
}): void {
  const { doc, companyAddress, startY, pageWidth } = params;
  const textX = 52;
  const footerStartY = Math.max(startY, 599);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(0, 0, 0);
  doc.text("Disclaimer", textX, footerStartY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(17, 17, 17);
  let dy = footerStartY + 10.5;
  for (const line of DISCLAIMER_LINES) {
    const wrapped = doc.splitTextToSize(line, 492);
    doc.text(wrapped, textX, dy);
    dy += wrapped.length * 8.2;
  }

  doc.setFontSize(6.5);
  doc.text(companyAddress, pageWidth / 2, dy + 12, { align: "center" });
}
