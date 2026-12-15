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
  const { doc, footerLabel, pageNumber, totalPages, pageWidth, pageHeight } = params;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(0, 0, 0);
  doc.text(footerLabel || IDFC_DEFAULT_REGISTERED_OFFICE, pageWidth / 2, pageHeight - 30, {
    align: "center",
  });
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - 50, pageHeight - 10, {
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
  const { doc, bank, assets, statementPeriod, marginX } = params;
  const topY = 42;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text("STATEMENT OF ACCOUNT", marginX, topY);

  const logo = bank.logoPath ? assets[bank.logoPath] : undefined;
  if (logo) {
    const logoW = 102.5;
    const logoH = logoW * (logo.height / logo.width);
    doc.addImage(logo.dataUrl, logo.format, 420, 38, logoW, logoH);
  }

  const metaRows: Array<[string, string, number]> = [
    ["CUSTOMER ID", bank.customerId || "-", 62],
    ["ACCOUNT NO", bank.accountNumber, 77],
    ["STATEMENT PERIOD", statementPeriod, 92],
  ];

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (const [label, value, rowY] of metaRows) {
    doc.text(label, marginX, rowY);
    doc.text(":", 130, rowY);
    doc.text(value, 150, rowY);
  }

  return 106.7;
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
  const leftColonX = 130;
  const leftValX = 150;
  const rightColX = 320;

  const commAddress =
    bank.communicationAddress?.trim() ||
    formatCandidateMultilineAddress(bank.candidate, { includeCity: false });
  const leftItems: Array<[string, string, boolean]> = [
    ["CUSTOMER NAME", `Mr. ${bank.candidate.fullName.toUpperCase()}`, true],
    ["COMMUNICATION\nADDRESS", commAddress, false],
    ["EMAIL ID", bank.emailMasked || "-", false],
    ["PHONE NO", bank.phoneMasked || "-", false],
    ["CKYC ID", bank.ckycMasked || "-", false],
    ["NOMINATION", bank.nomination || "Not Registered", false],
  ];

  const rightItems: Array<{
    label: string;
    value: string;
    colonX: number;
    valueX: number;
    maxW: number;
    lineStep: number;
  }> = [
    {
      label: "ACCOUNT BRANCH",
      value: bank.branch,
      colonX: 420,
      valueX: 430,
      maxW: marginX + contentWidth - 430,
      lineStep: 20,
    },
    {
      label: "BRANCH ADDRESS",
      value: bank.branchAddress || "-",
      colonX: 420,
      valueX: 430,
      maxW: marginX + contentWidth - 430,
      lineStep: 20,
    },
    { label: "IFSC", value: bank.ifsc, colonX: 460, valueX: 480, maxW: 92, lineStep: 20 },
    { label: "MICR", value: bank.micr || "-", colonX: 460, valueX: 480, maxW: 92, lineStep: 20 },
    {
      label: "ACCOUNT OPENING DATE",
      value: bank.accountOpeningDate || "-",
      colonX: 460,
      valueX: 480,
      maxW: 92,
      lineStep: 20,
    },
    {
      label: "ACCOUNT STATUS",
      value: bank.accountStatus || "ACTIVE",
      colonX: 460,
      valueX: 480,
      maxW: 92,
      lineStep: 20,
    },
    {
      label: "ACCOUNT TYPE",
      value: bank.accountType,
      colonX: 460,
      valueX: 480,
      maxW: 88,
      lineStep: 10,
    },
    { label: "CURRENCY", value: bank.currency, colonX: 460, valueX: 480, maxW: 92, lineStep: 20 },
  ];

  let leftY = startY;
  doc.setFontSize(10);
  for (const [label, value, boldValue] of leftItems) {
    const labelLines = label.split("\n");
    const isEmail = label === "EMAIL ID" && value.includes("@");
    doc.setFont("helvetica", boldValue ? "bold" : "normal");
    const valLines: string[] = doc.splitTextToSize(value, rightColX - leftValX - 8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    labelLines.forEach((line, idx) => doc.text(line, leftColX, leftY + idx * 10));
    doc.text(":", leftColonX, leftY);

    doc.setFont("helvetica", boldValue ? "bold" : "normal");
    doc.setTextColor(0, 0, isEmail ? 255 : 0);
    valLines.forEach((line, idx) => {
      const ly = leftY + idx * 20;
      doc.text(line, leftValX, ly);
      if (isEmail) {
        doc.link(leftValX, ly - 8, doc.getTextWidth(line), 11, {
          url: `mailto:${line}`,
        });
      }
    });

    leftY += Math.max(20, valLines.length * 20);
  }

  let rightY = startY;
  for (const item of rightItems) {
    doc.setFont("helvetica", "normal");
    const valLines: string[] = doc.splitTextToSize(item.value, item.maxW);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(item.label, rightColX, rightY);
    doc.text(":", item.colonX, rightY);

    doc.setFont("helvetica", "normal");
    valLines.forEach((line, idx) => {
      doc.text(line, item.valueX, rightY + idx * item.lineStep);
    });
    rightY +=
      item.label === "ACCOUNT TYPE"
        ? valLines.length > 1
          ? valLines.length * 10 + 10
          : 20
        : valLines.length * 20;
  }

  doc.setTextColor(0, 0, 0);
  return Math.max(leftY, rightY);
}
