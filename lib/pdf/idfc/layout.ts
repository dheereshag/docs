import type { jsPDF } from "jspdf";
import { formatCandidateMultilineAddress } from "@/lib/candidates/format";
import type { BankDTO } from "@/lib/types/bank";
import type { PdfAssetMap } from "../types";
import { IDFC_DEFAULT_REGISTERED_OFFICE } from "./constants";

export { drawIdfcFinalInfoPage } from "./final-page";
export { drawIdfcSummaryBox } from "./summary-box";

export function drawIdfcPageFooter(params: {
  doc: jsPDF;
  footerLabel: string;
  pageNumber: number;
  totalPages: number;
  pageWidth: number;
  pageHeight: number;
  marginX: number;
}): void {
  const { doc, footerLabel, pageNumber, totalPages, pageWidth, pageHeight, marginX } = params;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(0, 0, 0);
  doc.text(footerLabel || IDFC_DEFAULT_REGISTERED_OFFICE, pageWidth / 2, pageHeight - 29, {
    align: "center",
  });
  doc.setFontSize(8);
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - marginX - 18, pageHeight - 9.5, {
    align: "right",
  });
}

export function drawIdfcTopBanner(params: {
  doc: jsPDF;
  bank: BankDTO;
  assets: PdfAssetMap;
  statementPeriod: string;
  pageWidth: number;
  marginX: number;
}): number {
  const { doc, bank, assets, statementPeriod, pageWidth, marginX } = params;
  const contentWidth = pageWidth - marginX * 2;
  const topY = 42;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text("STATEMENT OF ACCOUNT", marginX, topY);

  const logo = bank.logoPath ? assets[bank.logoPath] : undefined;
  if (logo) {
    const logoW = 92;
    const logoH = logoW * (logo.height / logo.width);
    doc.addImage(logo.dataUrl, logo.format, marginX + contentWidth * 0.73, 35, logoW, logoH);
  }

  const metaRows: Array<[string, string, number]> = [
    ["CUSTOMER ID", bank.customerId || "-", 58],
    ["ACCOUNT NO", bank.accountNumber, 73],
    ["STATEMENT PERIOD", statementPeriod, 90],
  ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  for (const [label, value, rowY] of metaRows) {
    doc.text(label, marginX, rowY);
    doc.text(":", marginX + 112, rowY);
    doc.text(value, marginX + 130, rowY);
  }

  return 106.6;
}

export function drawIdfcCustomerMetadataGrid(params: {
  doc: jsPDF;
  bank: BankDTO;
  startY: number;
  marginX: number;
  contentWidth: number;
}): number {
  const { doc, bank, startY, marginX, contentWidth } = params;
  const leftColX = marginX;
  const rightColX = marginX + contentWidth * 0.5;
  const leftLabelW = 110;
  const rightLabelW = 136;

  const commAddress =
    bank.communicationAddress?.trim() || formatCandidateMultilineAddress(bank.candidate);
  const leftItems: Array<[string, string, boolean]> = [
    ["CUSTOMER NAME", `Mr. ${bank.candidate.fullName.toUpperCase()}`, true],
    ["COMMUNICATION\nADDRESS", commAddress, false],
    ["EMAIL ID", bank.emailMasked || "-", false],
    ["PHONE NO", bank.phoneMasked || "-", false],
    ["CKYC ID", bank.ckycMasked || "-", false],
    ["NOMINATION", bank.nomination || "Not Registered", false],
  ];

  const rightItems: Array<[string, string, boolean]> = [
    ["ACCOUNT BRANCH", bank.branch, false],
    ["BRANCH ADDRESS", bank.branchAddress || "-", false],
    ["IFSC", bank.ifsc, false],
    ["MICR", bank.micr || "-", false],
    ["ACCOUNT OPENING DATE", bank.accountOpeningDate || "-", false],
    ["ACCOUNT STATUS", bank.accountStatus || "ACTIVE", false],
    ["ACCOUNT TYPE", bank.accountType, false],
    ["CURRENCY", bank.currency, false],
  ];

  let leftY = startY;
  doc.setFontSize(8.8);
  for (const [label, value, boldValue] of leftItems) {
    const labelLines = label.split("\n");
    const isAddress = label.startsWith("COMMUNICATION");
    const isEmail = label === "EMAIL ID" && value.includes("@");
    const valLines = doc.splitTextToSize(value, contentWidth * 0.5 - leftLabelW - 22);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(labelLines, leftColX, leftY);
    doc.text(":", leftColX + leftLabelW, leftY);

    doc.setFont("helvetica", boldValue ? "bold" : "normal");
    doc.setTextColor(0, 0, isEmail ? 238 : 0);
    const lineStep = isAddress ? 20 : 12;
    valLines.forEach((line: string, idx: number) => {
      const ly = leftY + idx * lineStep;
      doc.text(line, leftColX + leftLabelW + 14, ly);
      if (isEmail) {
        doc.link(leftColX + leftLabelW + 14, ly - 8, doc.getTextWidth(line), 11, {
          url: `mailto:${line}`,
        });
      }
    });

    leftY += Math.max(20, valLines.length * 20);
  }

  let rightY = startY;
  for (const [label, value, boldValue] of rightItems) {
    const isAcctType = label === "ACCOUNT TYPE";
    const maxW = isAcctType ? 70 : contentWidth * 0.5 - rightLabelW - 14;
    const valLines = doc.splitTextToSize(value, maxW);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(label, rightColX, rightY);
    doc.text(":", rightColX + rightLabelW, rightY);

    doc.setFont("helvetica", boldValue ? "bold" : "normal");
    const lineStep = isAcctType ? 10 : 20;
    valLines.forEach((line: string, idx: number) => {
      doc.text(line, rightColX + rightLabelW + 10, rightY + idx * lineStep);
    });
    rightY += isAcctType ? (valLines.length > 1 ? 30 : 20) : valLines.length * 20;
  }

  doc.setTextColor(0, 0, 0);
  return Math.max(leftY, rightY) + 0.5;
}
