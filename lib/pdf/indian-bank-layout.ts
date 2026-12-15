import type { jsPDF } from "jspdf";
import { formatInrCurrency } from "@/lib/bank/format";
import type { BankDTO, BankLedgerSummary } from "@/lib/types/bank";
import type { PdfAssetMap } from "./types";

export { drawIndianBankPage1Header } from "./indian-bank-header";

export interface IndianBankColumnSpec {
  key: "date" | "details" | "debit" | "credit" | "balance";
  label: string;
  x: number;
  width: number;
  align: "left" | "center" | "right";
}

export function drawIndianBankWatermarkAndFooter(params: {
  doc: jsPDF;
  bank: BankDTO;
  assets: PdfAssetMap;
  pageNumber: number;
  totalPages: number;
  pageWidth: number;
  pageHeight: number;
  marginX: number;
}): void {
  const { doc, bank, assets, pageNumber, totalPages, pageWidth, pageHeight, marginX } = params;
  const watermark = bank.watermarkPath ? assets[bank.watermarkPath] : undefined;
  if (watermark) {
    const targetW = 360;
    const targetH = targetW * (watermark.height / watermark.width);
    const wmX = (pageWidth - targetW) / 2;
    const wmY = (pageHeight - targetH) / 2 + (pageNumber === 1 ? 0 : 25);
    doc.saveGraphicsState();
    doc.setGState(doc.GState({ opacity: 0.9 }));
    doc.addImage(watermark.dataUrl, watermark.format, wmX, wmY, targetW, targetH);
    doc.restoreGraphicsState();
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(85, 85, 85);
  doc.text(bank.footerLabel, marginX, pageHeight - 24);
  doc.text(`${pageNumber}/${totalPages}`, pageWidth - marginX, pageHeight - 24, { align: "right" });
}

export function drawIndianBankActivityHeader(
  doc: jsPDF,
  cols: IndianBankColumnSpec[],
  y: number,
  marginX: number,
  endX: number,
): number {
  doc.setDrawColor(119, 119, 119);
  doc.setLineWidth(0.75);
  doc.line(marginX, y, endX, y);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(17, 17, 17);
  const textY = y + 14;
  for (const col of cols) {
    const anchorX =
      col.align === "right"
        ? col.x + col.width - 3
        : col.align === "center"
          ? col.x + col.width / 2
          : col.x + 3;
    doc.text(col.label, anchorX, textY, { align: col.align });
  }

  const bottomY = y + 22;
  doc.line(marginX, bottomY, endX, bottomY);
  return bottomY;
}

export function renderIndianBankRows(params: {
  doc: jsPDF;
  cols: IndianBankColumnSpec[];
  rows: BankLedgerSummary["transactions"];
  currency: string;
  startY: number;
  marginX: number;
  endX: number;
}): number {
  const { doc, cols, rows, currency, startY, marginX, endX } = params;
  let cursorY = startY;
  doc.setFontSize(8.5);
  for (const row of rows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(17, 17, 17);
    const wrappedDetails = doc.splitTextToSize(row.details, cols[1]!.width - 8);
    const rh = Math.max(24, wrappedDetails.length * 11.5 + 14);
    const textTop = cursorY + 13;

    doc.text(row.txnDate, cols[0]!.x + 3, textTop);
    doc.text(wrappedDetails, cols[1]!.x + 3, textTop);
    doc.text(
      row.debit > 0 ? formatInrCurrency(row.debit, currency) : "-",
      cols[2]!.x + cols[2]!.width / 2,
      textTop,
      { align: "center" },
    );
    doc.text(
      row.credit > 0 ? formatInrCurrency(row.credit, currency) : "-",
      cols[3]!.x + cols[3]!.width / 2,
      textTop,
      { align: "center" },
    );
    doc.text(formatInrCurrency(row.balance, currency), endX - 3, textTop, { align: "right" });

    cursorY += rh;
    doc.setDrawColor(136, 136, 136);
    doc.setLineWidth(0.5);
    doc.line(marginX, cursorY, endX, cursorY);
  }
  return cursorY;
}

export function drawIndianBankTotalsBlock(params: {
  doc: jsPDF;
  cols: IndianBankColumnSpec[];
  ledger: BankLedgerSummary;
  currency: string;
  startY: number;
  marginX: number;
  endX: number;
}): void {
  const { doc, cols, ledger, currency, startY, marginX, endX } = params;
  let py = startY + 18;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(17, 17, 17);
  doc.text("Ending Balance", cols[0]!.x + 3, py);
  doc.text(formatInrCurrency(ledger.endingBalance, currency), endX - 3, py, { align: "right" });

  py += 12;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.1);
  doc.line(marginX, py, endX, py);
  py += 15;
  doc.text("Total", cols[0]!.x + 3, py);
  doc.text(formatInrCurrency(ledger.totalDebits, currency), cols[2]!.x + cols[2]!.width / 2, py, {
    align: "center",
  });
  doc.text(formatInrCurrency(ledger.totalCredits, currency), cols[3]!.x + cols[3]!.width / 2, py, {
    align: "center",
  });
  py += 10;
  doc.line(marginX, py, endX, py);
}
