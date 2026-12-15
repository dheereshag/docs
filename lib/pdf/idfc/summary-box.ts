import type { jsPDF } from "jspdf";
import { formatIdfcAmount } from "@/lib/bank/format";

export function drawIdfcSummaryBox(params: {
  doc: jsPDF;
  y: number;
  marginX: number;
  contentWidth: number;
  openingBalance: number;
  totalDebits: number;
  totalCredits: number;
  endingBalance: number;
}): number {
  const {
    doc,
    y,
    marginX,
    contentWidth,
    openingBalance,
    totalDebits,
    totalCredits,
    endingBalance,
  } = params;
  const colW = contentWidth / 4;
  const headerH = 20;
  const totalH = 40;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);
  doc.rect(marginX, y, contentWidth, totalH);
  doc.line(marginX, y + headerH, marginX + contentWidth, y + headerH);
  for (let i = 1; i < 4; i++) {
    doc.line(marginX + colW * i, y, marginX + colW * i, y + totalH);
  }

  const headers = ["Opening Balance", "Total Debit", "Total Credit", "Closing Balance"];
  const values = [
    formatIdfcAmount(openingBalance),
    formatIdfcAmount(totalDebits),
    formatIdfcAmount(totalCredits),
    formatIdfcAmount(endingBalance),
  ];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  headers.forEach((h, i) =>
    doc.text(h, marginX + colW * i + colW / 2, y + 12, { align: "center" }),
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  values.forEach((val, i) =>
    doc.text(val, marginX + colW * (i + 1) - 1.5, y + headerH + 10, { align: "right" }),
  );

  return y + totalH + 20;
}
