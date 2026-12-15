import { jsPDF } from "jspdf";
import { formatInvoicePdfInrAmount } from "@/lib/invoice/format";
import { drawInvoiceFooterAndDisclaimer, drawInvoiceHeaderAndParties } from "./invoice-layout";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";

function resolvePdfInrText(settings: InvoiceSettingsDTO, slip: InvoiceSlipDTO): string {
  const numericAmount = Number(settings.candidate.monthlyCompensationInr);
  if (Number.isFinite(numericAmount) && numericAmount > 0) {
    return formatInvoicePdfInrAmount(numericAmount);
  }
  const parsed = Number(slip.amountInr.replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? formatInvoicePdfInrAmount(parsed) : slip.amountInr;
}

export function buildInvoicePdf(params: {
  settings: InvoiceSettingsDTO;
  slip: InvoiceSlipDTO;
}): jsPDF {
  const { settings, slip } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const boxX = 45;
  const boxW = 500;
  const textX = 53;
  const amountInrX = 414;
  const amountUsdX = 537;
  const fxColX = 237;

  doc.setProperties({
    title: `${settings.pdfTitle} - ${slip.buyer} - ${slip.dueDateIso}`,
    author: settings.pdfAuthor,
    creator: settings.pdfCreator,
    subject: settings.pdfSubject,
  });

  let y = drawInvoiceHeaderAndParties({ doc, settings, slip });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Contract", 55, y);
  doc.text("Scope", 241, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);
  doc.text("Traditional", 55, y + 24);
  doc.text(settings.candidate.role, 241, y + 24);

  y += 54;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 17);
  doc.text("ITEM", textX, y);
  doc.text("AMOUNT(INR)", amountInrX, y, { align: "right" });
  doc.text("AMOUNT", amountUsdX, y, { align: "right" });

  y += 9.5;
  doc.setDrawColor(164, 164, 164);
  doc.setLineWidth(0.75);
  doc.line(boxX, y, boxX + boxW, y);
  y += 14.5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(settings.candidate.role, textX, y);

  doc.setFont("helvetica", "normal");
  doc.setTextColor(51, 51, 51);
  doc.text(resolvePdfInrText(settings, slip), amountInrX, y, { align: "right" });
  doc.text(slip.amountUsd, amountUsdX, y, { align: "right" });

  y += 24;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 17);
  doc.text("EXCHANGE RATE", textX, y);
  y += 10.5;
  doc.setDrawColor(164, 164, 164);
  doc.setLineWidth(0.75);
  doc.line(boxX, y, boxX + boxW, y);
  y += 14;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(85, 85, 85);
  doc.text("USD to INR", textX, y);
  doc.text(slip.rateText, fxColX, y);

  y += 57.5;

  const bannerHeight = 76;
  const leftBannerW = 287;
  const rightBannerW = boxW - leftBannerW;

  doc.setFillColor(230, 230, 230);
  doc.rect(boxX, y, leftBannerW, bannerHeight, "F");
  doc.setFillColor(184, 184, 184);
  doc.rect(boxX + leftBannerW, y, rightBannerW, bannerHeight, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  const leftNumX = 65;
  const subtotalW = doc.getTextWidth(slip.amountUsd);
  const plusX = Math.max(170, leftNumX + subtotalW + 16);
  const taxX = plusX + 20;

  doc.setFontSize(7.5);
  doc.setTextColor(113, 113, 113);
  doc.text("SUBTOTAL", leftNumX, y + 24);
  doc.text("TAX (%)", taxX, y + 24);

  doc.setTextColor(75, 75, 75);
  doc.text("TOTAL", boxX + boxW - 20, y + 24, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(0, 0, 0);
  doc.text(slip.amountUsd, leftNumX, y + 52);
  doc.setFontSize(12);
  doc.text("+", plusX, y + 51);
  doc.setFontSize(15);
  doc.text("0.00 USD", taxX, y + 52);
  doc.text(slip.amountUsd, boxX + boxW - 20, y + 52, { align: "right" });

  y += bannerHeight + 20;

  doc.setFillColor(243, 243, 243);
  doc.rect(boxX, y, boxW, 28.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Notes:", 56, y + 15.5);

  y += 48;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Contractor payment date:", 47, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(85, 85, 85);
  doc.text(slip.dueDate, 146, y);

  drawInvoiceFooterAndDisclaimer({
    doc,
    companyAddress: settings.companyAddress,
    startY: y + 84,
    pageWidth,
  });

  return doc;
}
