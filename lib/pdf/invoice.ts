import { jsPDF } from "jspdf";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";

const DISCLAIMER_LINES = [
  "FX rate is provided by a third party FX application.",
  "No VAT or other taxes are levied in this invoice.",
  "Contractor is solely liable for payment of local taxes.",
  "Contractor is solely liable for compliance with local labor and social security laws.",
  "Ontop Holdings Inc. is authorized to invoice on behalf of Ontop IC Operations LLC as affiliates and part of the same corporate group.",
  "This document is intended for internal use within Ontop processes and does not constitute a valid equivalent to local and electronic invoices.",
];

export function buildInvoicePdf(params: {
  settings: InvoiceSettingsDTO;
  slip: InvoiceSlipDTO;
}): jsPDF {
  const { settings, slip } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;

  doc.setProperties({
    title: `${settings.pdfTitle} - ${slip.buyer} - ${slip.dueDateIso}`,
    author: settings.pdfAuthor,
    creator: settings.pdfCreator,
    subject: settings.pdfSubject,
  });

  let y = 58;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(123, 128, 134);
  doc.text("I N V O I C E", marginX, y);
  y += 42;

  // 3-column grid: Seller (39%), Buyer (29%), Meta (32%)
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

  y = Math.max(sellerY, buyerY, metaY) + 26;

  // Contract & Scope
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(0, 0, 0);
  doc.text("Contract", col1X, y);
  doc.text("Scope", col2X, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);
  doc.text("Traditional", col1X, y + 15);
  doc.text(settings.candidate.role, col2X, y + 15);

  y += 46;

  // Line Item Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 17);
  doc.text("ITEM", col1X, y);
  doc.text("AMOUNT(INR)", col2X, y);
  doc.text("AMOUNT", pageWidth - marginX, y, { align: "right" });

  y += 6;
  doc.setDrawColor(34, 34, 34);
  doc.setLineWidth(1.2);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(settings.candidate.role, col1X, y);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 51, 51);
  doc.text(slip.amountInr, col2X, y);
  doc.text(slip.amountUsd, pageWidth - marginX, y, { align: "right" });

  y += 34;

  // Exchange Rate Section
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 17);
  doc.text("EXCHANGE RATE", col1X, y);
  y += 6;
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(51, 51, 51);
  doc.text("USD to INR", col1X, y);
  doc.text(slip.rateText, col2X, y);

  y += 46;

  // Summary Banner
  const bannerHeight = 62;
  const leftBannerWidth = contentWidth * 0.58;
  const rightBannerWidth = contentWidth * 0.42;

  doc.setFillColor(237, 237, 237);
  doc.rect(marginX, y, leftBannerWidth, bannerHeight, "F");
  doc.setFillColor(181, 181, 181);
  doc.rect(marginX + leftBannerWidth, y, rightBannerWidth, bannerHeight, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(113, 113, 113);
  doc.text("SUBTOTAL", marginX + 20, y + 18);
  doc.text("TAX (%)", marginX + 148, y + 18);

  doc.setTextColor(75, 75, 75);
  doc.text("TOTAL", pageWidth - marginX - 20, y + 18, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(0, 0, 0);
  doc.text(slip.amountUsd, marginX + 20, y + 45);
  doc.setFontSize(12);
  doc.text("+", marginX + 128, y + 44);
  doc.setFontSize(15);
  doc.text("0.00 USD", marginX + 148, y + 45);
  doc.text(slip.amountUsd, pageWidth - marginX - 20, y + 45, { align: "right" });

  y += bannerHeight + 18;

  // Notes box
  doc.setFillColor(242, 242, 242);
  doc.rect(marginX, y, contentWidth, 24, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Notes:", marginX + 12, y + 15);

  y += 42;

  // Contractor Payment Date
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Contractor payment date:", marginX, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(85, 85, 85);
  doc.text(slip.paymentDate, marginX + 130, y);

  // Footer Disclaimer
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
  doc.text(settings.companyAddress, pageWidth / 2, pageHeight - 28, { align: "center" });

  return doc;
}
