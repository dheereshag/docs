import { jsPDF } from "jspdf";
import { drawInvoiceFooterAndDisclaimer, drawInvoiceHeaderAndParties } from "./invoice-layout";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";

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
  const col1X = marginX;
  const col2X = marginX + contentWidth * 0.39;

  doc.setProperties({
    title: `${settings.pdfTitle} - ${slip.buyer} - ${slip.dueDateIso}`,
    author: settings.pdfAuthor,
    creator: settings.pdfCreator,
    subject: settings.pdfSubject,
  });

  let y = drawInvoiceHeaderAndParties({ doc, settings, slip, marginX, contentWidth });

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

  // Contractor Payment Date (always equals dueDate)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Contractor payment date:", marginX, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(85, 85, 85);
  doc.text(slip.dueDate, marginX + 130, y);

  drawInvoiceFooterAndDisclaimer({
    doc,
    companyAddress: settings.companyAddress,
    marginX,
    pageWidth,
    pageHeight,
    contentWidth,
  });

  return doc;
}
