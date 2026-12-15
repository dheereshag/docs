import { jsPDF } from "jspdf";
import { computeBankLedger, formatInrCurrency } from "@/lib/bank/format";
import { formatCandidateMultilineAddress } from "@/lib/candidates/format";
import type { BankDTO } from "@/lib/types/bank";
import { buildIdfcBankStatementPdf } from "./idfc-statement";
import type { PdfAssetMap } from "./types";

interface TableColumnSpec {
  key: "date" | "details" | "debit" | "credit" | "balance";
  label: string;
  x: number;
  width: number;
  align: "left" | "center" | "right";
}

function drawWatermarkAndFooter(params: {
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

function drawActivityTableHeader(
  doc: jsPDF,
  cols: TableColumnSpec[],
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

export function buildBankStatementPdf(params: { bank: BankDTO; assets: PdfAssetMap }): jsPDF {
  if (params.bank.slug === "idfc") {
    return buildIdfcBankStatementPdf(params);
  }
  const { bank, assets } = params;
  const ledger = computeBankLedger(bank.openingBalance, bank.transactions);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
    encryption: bank.password
      ? {
          userPassword: bank.password,
          ownerPassword: bank.password,
          userPermissions: ["print"],
        }
      : undefined,
  });

  doc.setProperties({
    title: `Account Statement - ${bank.displayName}`,
    author: bank.displayName,
    creator: bank.pdfCreator,
    subject: "Account Statement",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 36;
  const contentWidth = pageWidth - marginX * 2;
  const endX = pageWidth - marginX;

  const cols: TableColumnSpec[] = [
    { key: "date", label: "Date", x: marginX, width: contentWidth * 0.17, align: "left" },
    {
      key: "details",
      label: "Transaction Details",
      x: marginX + contentWidth * 0.17,
      width: contentWidth * 0.43,
      align: "left",
    },
    {
      key: "debit",
      label: "Debits",
      x: marginX + contentWidth * 0.6,
      width: contentWidth * 0.14,
      align: "center",
    },
    {
      key: "credit",
      label: "Credits",
      x: marginX + contentWidth * 0.74,
      width: contentWidth * 0.12,
      align: "center",
    },
    {
      key: "balance",
      label: "Balance",
      x: marginX + contentWidth * 0.86,
      width: contentWidth * 0.14,
      align: "right",
    },
  ];

  const rowHeightFor = (details: string): number => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const wrapped = doc.splitTextToSize(details, cols[1].width - 8);
    return Math.max(24, wrapped.length * 11.5 + 14);
  };

  // Pre-calculate Page 1 header height so pagination & totalPages are exact
  const detailsRows: Array<[string, string, boolean]> = [
    ["Account Holder Name", bank.candidate.fullName, true],
    ["Account Type", bank.accountType, false],
    ["Account Number", bank.accountNumber, false],
    ["Customer's Address", formatCandidateMultilineAddress(bank.candidate), false],
    ["Branch Name", bank.branch, false],
    ["IFSC", bank.ifsc, false],
    ["Account Currency", bank.currency, false],
  ];

  let previewLeftY = 38 + 84 + 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  for (const [, value] of detailsRows) {
    const valLines = doc.splitTextToSize(value, contentWidth * 0.25);
    previewLeftY += Math.max(14, valLines.length * 11 + 4);
  }
  const previewRightY = 38 + 84 + 18 + 3 * 15 + 14;
  const page1TableStartY = Math.max(previewLeftY, previewRightY) + 18 + 12 + 22;

  const page1Count = Math.max(0, bank.page1ItemCount);
  const page1Rows: typeof ledger.transactions = [];
  const remainingRows: typeof ledger.transactions = [];
  let page1CursorY = page1TableStartY;

  for (let i = 0; i < ledger.transactions.length; i++) {
    const row = ledger.transactions[i];
    const rh = rowHeightFor(row.details);
    if (i < page1Count && page1CursorY + rh <= pageHeight - 44) {
      page1Rows.push(row);
      page1CursorY += rh;
    } else {
      remainingRows.push(...ledger.transactions.slice(i));
      break;
    }
  }

  const extraPages: Array<typeof ledger.transactions> = [];
  if (remainingRows.length > 0) {
    let currentChunk: typeof ledger.transactions = [];
    let currentY = 62;
    for (const row of remainingRows) {
      const rh = rowHeightFor(row.details);
      if (currentY + rh > pageHeight - 110 && currentChunk.length > 0) {
        extraPages.push(currentChunk);
        currentChunk = [row];
        currentY = 62 + rh;
      } else {
        currentChunk.push(row);
        currentY += rh;
      }
    }
    if (currentChunk.length > 0) {
      extraPages.push(currentChunk);
    }
  } else if (page1CursorY + 60 > pageHeight - 40) {
    // Page 1 rows filled the page; put Ending Balance & Total on page 2
    extraPages.push([]);
  }

  const totalPages = 1 + extraPages.length;

  // --- PAGE 1 ---
  drawWatermarkAndFooter({
    doc,
    bank,
    assets,
    pageNumber: 1,
    totalPages,
    pageWidth,
    pageHeight,
    marginX,
  });

  let y = 38;
  const logo = bank.logoPath ? assets[bank.logoPath] : undefined;
  if (logo) {
    const logoH = 34;
    const logoW = logoH * (logo.width / logo.height);
    doc.addImage(logo.dataUrl, logo.format, marginX, y, logoW, logoH);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(34, 34, 34);
  doc.text("ACCOUNT STATEMENT", pageWidth / 2, y + 20, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Last ${ledger.transactions.length} Transactions`, pageWidth / 2, y + 52, {
    align: "center",
  });

  y += 84;

  // Details & Summary grid
  const leftColX = marginX;
  const rightColX = marginX + contentWidth * 0.52;
  const rightColWidth = contentWidth * 0.48;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text("ACCOUNT DETAILS", leftColX, y);
  doc.text("ACCOUNT SUMMARY", rightColX, y);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.1);
  doc.line(rightColX, y + 4, rightColX + rightColWidth, y + 4);

  let leftY = y + 18;
  doc.setFontSize(8.5);
  for (const [label, value, isBold] of detailsRows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(34, 34, 34);
    doc.text(label, leftColX, leftY);

    doc.setFont("helvetica", isBold ? "bold" : "normal");
    doc.setTextColor(17, 17, 17);
    const valLines = doc.splitTextToSize(value, contentWidth * 0.25);
    doc.text(valLines, leftColX + contentWidth * 0.21, leftY);
    leftY += Math.max(14, valLines.length * 11 + 4);
  }

  let rightY = y + 18;
  const summaryRows: Array<[string, string, boolean]> = [
    ["Opening Balance", formatInrCurrency(bank.openingBalance, bank.currency), false],
    ["Total Credits", `+ ${formatInrCurrency(ledger.totalCredits, bank.currency)}`, false],
    ["Total Debits", `- ${formatInrCurrency(ledger.totalDebits, bank.currency)}`, false],
  ];

  for (const [label, value, isBold] of summaryRows) {
    doc.setFont("helvetica", isBold ? "bold" : "normal");
    doc.setTextColor(34, 34, 34);
    doc.text(label, rightColX, rightY);
    doc.text(value, endX, rightY, { align: "right" });
    rightY += 15;
  }
  rightY += 14;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(17, 17, 17);
  doc.text("Ending Balance", rightColX, rightY);
  doc.text(formatInrCurrency(ledger.endingBalance, bank.currency), endX, rightY, {
    align: "right",
  });

  y = Math.max(leftY, rightY) + 18;

  // Account Activity Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text("ACCOUNT ACTIVITY", marginX, y);
  y += 12;

  y = drawActivityTableHeader(doc, cols, y, marginX, endX);

  const renderRows = (rows: typeof ledger.transactions, startY: number): number => {
    let cursorY = startY;
    doc.setFontSize(8.5);
    for (const row of rows) {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(17, 17, 17);
      const wrappedDetails = doc.splitTextToSize(row.details, cols[1].width - 8);
      const rh = Math.max(24, wrappedDetails.length * 11.5 + 14);
      const textTop = cursorY + 13;

      doc.text(row.txnDate, cols[0].x + 3, textTop);
      doc.text(wrappedDetails, cols[1].x + 3, textTop);
      doc.text(
        row.debit > 0 ? formatInrCurrency(row.debit, bank.currency) : "-",
        cols[2].x + cols[2].width / 2,
        textTop,
        { align: "center" },
      );
      doc.text(
        row.credit > 0 ? formatInrCurrency(row.credit, bank.currency) : "-",
        cols[3].x + cols[3].width / 2,
        textTop,
        { align: "center" },
      );
      doc.text(formatInrCurrency(row.balance, bank.currency), endX - 3, textTop, {
        align: "right",
      });

      cursorY += rh;
      doc.setDrawColor(136, 136, 136);
      doc.setLineWidth(0.5);
      doc.line(marginX, cursorY, endX, cursorY);
    }
    return cursorY;
  };

  const drawTotalsBlock = (startY: number): void => {
    let py = startY + 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(17, 17, 17);
    doc.text("Ending Balance", cols[0].x + 3, py);
    doc.text(formatInrCurrency(ledger.endingBalance, bank.currency), endX - 3, py, {
      align: "right",
    });

    py += 12;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1.1);
    doc.line(marginX, py, endX, py);
    py += 15;
    doc.text("Total", cols[0].x + 3, py);
    doc.text(
      formatInrCurrency(ledger.totalDebits, bank.currency),
      cols[2].x + cols[2].width / 2,
      py,
      {
        align: "center",
      },
    );
    doc.text(
      formatInrCurrency(ledger.totalCredits, bank.currency),
      cols[3].x + cols[3].width / 2,
      py,
      {
        align: "center",
      },
    );
    py += 10;
    doc.line(marginX, py, endX, py);
  };

  const afterPage1Y = renderRows(page1Rows, y);
  if (extraPages.length === 0) {
    drawTotalsBlock(afterPage1Y);
  }

  // --- SUBSEQUENT PAGES ---
  extraPages.forEach((chunk, index) => {
    doc.addPage();
    const pageNumber = index + 2;
    drawWatermarkAndFooter({
      doc,
      bank,
      assets,
      pageNumber,
      totalPages,
      pageWidth,
      pageHeight,
      marginX,
    });

    let py = drawActivityTableHeader(doc, cols, 40, marginX, endX);
    py = renderRows(chunk, py);

    // On final page draw Ending Balance + Total rows
    if (pageNumber === totalPages) {
      drawTotalsBlock(py);
    }
  });

  return doc;
}
