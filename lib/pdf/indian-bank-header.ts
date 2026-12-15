import type { jsPDF } from "jspdf";
import { formatInrCurrency } from "@/lib/bank/format";
import { formatCandidateMultilineAddress } from "@/lib/candidates/format";
import type { BankDTO, BankLedgerSummary } from "@/lib/types/bank";
import type { PdfAssetMap } from "./types";

export function drawIndianBankPage1Header(params: {
  doc: jsPDF;
  bank: BankDTO;
  assets: PdfAssetMap;
  periodOpeningBalance: number;
  ledger: BankLedgerSummary;
  pageWidth: number;
  marginX: number;
  contentWidth: number;
  endX: number;
}): number {
  const {
    doc,
    bank,
    assets,
    periodOpeningBalance,
    ledger,
    pageWidth,
    marginX,
    contentWidth,
    endX,
  } = params;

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

  const detailsRows: Array<[string, string, boolean]> = [
    ["Account Holder Name", bank.candidate.fullName, true],
    ["Account Type", bank.accountType, false],
    ["Account Number", bank.accountNumber, false],
    ["Customer's Address", formatCandidateMultilineAddress(bank.candidate), false],
    ["Branch Name", bank.branch, false],
    ["IFSC", bank.ifsc, false],
    ["Account Currency", bank.currency, false],
  ];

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
    ["Opening Balance", formatInrCurrency(periodOpeningBalance, bank.currency), false],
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

  const nextY = Math.max(leftY, rightY) + 18;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text("ACCOUNT ACTIVITY", marginX, nextY);
  return nextY + 12;
}
