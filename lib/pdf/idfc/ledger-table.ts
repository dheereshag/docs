import type { jsPDF } from "jspdf";
import { formatIdfcAmount, formatIdfcTxnDate } from "@/lib/bank/format";
import type { BankLedgerSummary } from "@/lib/types/bank";

export interface IdfcColumnSpec {
  label: string;
  x: number;
  width: number;
}

export function buildIdfcColumns(marginX: number, contentWidth: number): IdfcColumnSpec[] {
  const widths = [65, 60, 155, 48, 71, 73, contentWidth - 472];
  const labels = [
    "Transaction\nDate",
    "Value Date",
    "Particulars",
    "Cheque\nNo",
    "Debit",
    "Credit",
    "Balance",
  ];
  let cursor = marginX;
  return labels.map((label, idx) => {
    const spec: IdfcColumnSpec = { label, x: cursor, width: widths[idx]! };
    cursor += widths[idx]!;
    return spec;
  });
}

export function drawIdfcLedgerHeader(
  doc: jsPDF,
  cols: IdfcColumnSpec[],
  y: number,
  marginX: number,
  contentWidth: number,
): number {
  const headerH = 25;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.75);
  doc.rect(marginX, y, contentWidth, headerH);
  for (let i = 1; i < cols.length; i++) {
    doc.line(cols[i]!.x, y, cols[i]!.x, y + headerH);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.8);
  doc.setTextColor(0, 0, 0);
  for (const col of cols) {
    const lines = col.label.split("\n");
    doc.text(lines, col.x + col.width / 2, y + 10.5, { align: "center" });
  }
  return y + headerH;
}

export function drawIdfcOpeningBalanceRow(
  doc: jsPDF,
  cols: IdfcColumnSpec[],
  y: number,
  marginX: number,
  contentWidth: number,
  openingBalance: number,
): number {
  const rowH = 25;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.7);
  doc.rect(marginX, y, contentWidth, rowH);
  for (let i = 1; i < cols.length; i++) {
    doc.line(cols[i]!.x, y, cols[i]!.x, y + rowH);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.3);
  doc.setTextColor(0, 0, 0);
  doc.text("Opening Balance", cols[2]!.x + cols[2]!.width / 2, y + 15, { align: "center" });
  doc.text(formatIdfcAmount(openingBalance), cols[6]!.x + cols[6]!.width - 2.5, y + 15, {
    align: "right",
  });
  return y + rowH;
}

export function wrapIdfcParticulars(doc: jsPDF, details: string, maxWidth: number): string[] {
  const normalized = details.replace(/\//g, "/ ");
  const lines: string[] = doc.splitTextToSize(normalized, maxWidth);
  return lines.map((line) => line.replace(/\/ /g, "/"));
}

export function renderIdfcTransactionRows(params: {
  doc: jsPDF;
  cols: IdfcColumnSpec[];
  rows: BankLedgerSummary["transactions"];
  startY: number;
  marginX: number;
  contentWidth: number;
}): number {
  const { doc, cols, rows, startY, marginX, contentWidth } = params;
  let y = startY;

  for (const row of rows) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0);
    const wrappedDetails = wrapIdfcParticulars(doc, row.details, cols[2]!.width - 6);
    const rh = Math.max(25, wrappedDetails.length * 9.8 + 8);

    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.7);
    doc.rect(marginX, y, contentWidth, rh);
    for (let i = 1; i < cols.length; i++) {
      doc.line(cols[i]!.x, y, cols[i]!.x, y + rh);
    }

    const idfcDate = formatIdfcTxnDate(row.txnDate);
    const textTop = y + 12;
    doc.text(idfcDate, cols[0]!.x + 3, textTop);
    doc.text(idfcDate, cols[1]!.x + 3, textTop);
    doc.text(wrappedDetails, cols[2]!.x + 3, textTop);

    if (row.debit > 0) {
      doc.text(formatIdfcAmount(row.debit), cols[4]!.x + cols[4]!.width - 2.5, textTop, {
        align: "right",
      });
    }
    if (row.credit > 0) {
      doc.text(formatIdfcAmount(row.credit), cols[5]!.x + cols[5]!.width - 2.5, textTop, {
        align: "right",
      });
    }
    doc.text(formatIdfcAmount(row.balance), cols[6]!.x + cols[6]!.width - 2.5, textTop, {
      align: "right",
    });

    y += rh;
  }

  return y;
}
