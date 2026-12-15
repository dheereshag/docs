import type { jsPDF } from "jspdf";
import { formatIdfcAmount, formatIdfcTxnDate } from "@/lib/bank/format";
import type { BankLedgerSummary } from "@/lib/types/bank";
import { measureIdfcTransactionRow } from "./particulars";

export {
  measureIdfcTransactionRow,
  normalizeIdfcParticulars,
  wrapIdfcParticulars,
} from "./particulars";

export interface IdfcColumnSpec {
  label: string;
  x: number;
  width: number;
}

function drawRowGrid(
  doc: jsPDF,
  cols: IdfcColumnSpec[],
  marginX: number,
  y: number,
  contentWidth: number,
  rowHeight: number,
): void {
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);
  doc.rect(marginX, y, contentWidth, rowHeight);
  for (let i = 1; i < cols.length; i++) {
    doc.line(cols[i]!.x, y, cols[i]!.x, y + rowHeight);
  }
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
  drawRowGrid(doc, cols, marginX, y, contentWidth, headerH);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  for (const col of cols) {
    const lines = col.label.split("\n");
    const firstLine = lines[0]!;
    doc.text(firstLine, col.x + col.width / 2, y + 10, { align: "center" });
    if (lines[1]) {
      const subheaderX = col.x + (col.width - doc.getTextWidth(firstLine)) / 2;
      doc.text(lines[1], subheaderX, y + 20);
    }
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
  drawRowGrid(doc, cols, marginX, y, contentWidth, rowH);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text("Opening Balance", cols[2]!.x + cols[2]!.width / 2, y + 10, { align: "center" });
  doc.text(formatIdfcAmount(openingBalance), cols[6]!.x + cols[6]!.width - 2.1, y + 10, {
    align: "right",
  });
  return y + rowH;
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
    const { wrappedDetails, rowHeight: rh } = measureIdfcTransactionRow(
      doc,
      row.details,
      cols[2]!.width,
    );
    drawRowGrid(doc, cols, marginX, y, contentWidth, rh);
    doc.setTextColor(0, 0, 0);

    const idfcDate = formatIdfcTxnDate(row.txnDate);
    const textTop = y + 10;
    doc.text(idfcDate, cols[0]!.x + 5.7, textTop);
    doc.text(idfcDate, cols[1]!.x + 5.7, textTop);
    wrappedDetails.forEach((line, idx) => {
      doc.text(line, cols[2]!.x + 7, textTop + idx * 10);
    });

    if (row.debit > 0) {
      doc.text(formatIdfcAmount(row.debit), cols[4]!.x + cols[4]!.width - 2.4, textTop, {
        align: "right",
      });
    }
    if (row.credit > 0) {
      doc.text(formatIdfcAmount(row.credit), cols[5]!.x + cols[5]!.width - 2.4, textTop, {
        align: "right",
      });
    }
    doc.text(formatIdfcAmount(row.balance), cols[6]!.x + cols[6]!.width - 2.4, textTop, {
      align: "right",
    });

    y += rh;
  }

  return y;
}
