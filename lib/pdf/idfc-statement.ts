import { jsPDF } from "jspdf";
import {
  computeBankLedger,
  deriveStatementPeriod,
  formatIdfcAmount,
  formatIdfcTxnDate,
} from "@/lib/bank/format";
import { formatCandidateMultilineAddress } from "@/lib/candidates/format";
import type { BankDTO } from "@/lib/types/bank";
import type { PdfAssetMap } from "./types";

interface IdfcColumnSpec {
  label: string;
  x: number;
  width: number;
}

const ABBREVIATIONS: Array<[string, string]> = [
  ["A2A", "Account to Account"],
  ["ATM", "Automated Teller Machine"],
  ["CR", "Credit"],
  ["CVV", "Card Verification Value"],
  ["DR", "Debit"],
  ["FD", "Fixed Deposit"],
  ["FT", "Fund Transfer"],
  ["FT-REV", "Fund Transfer Reversal"],
  ["Fund Trf", "Fund Transfer"],
  ["IDFC", "Infrastructure Development Finance Company"],
  ["IFSC", "Indian Financial System Code"],
  ["IFT", "Internet Fund Transfer"],
  ["IMPS", "Immediate Payment Service"],
  ["IMPS-CIB", "IMPS Corporate Indian Banking"],
  ["IMPS-INET", "Immediate Payment Service Internet Banking"],
  ["IMPS-RIB", "Immediate Payment Service Retail Internet Banking"],
  ["MICR", "Magnetic Ink Character Recognition"],
  ["NEFT", "National Electronic Funds Transfer"],
  ["OTP", "One Time Password"],
  ["PIN", "Personal Identification Number"],
  ["POS", "Point of Sale"],
  ["RD", "Recurring Deposit"],
  ["RTGS", "Real Time Gross Settlement Systems"],
  ["SI", "Standing Instruction"],
  ["TPT", "Third Party Transfer"],
  ["TRF", "Transfer"],
  ["TXN", "Transaction"],
  ["UPI", "Unified Payment Interface"],
  ["URN", "Unique Reference Number"],
];

const DEFAULT_REGISTERED_OFFICE =
  "REGISTERED OFFICE: IDFC FIRST BANK LIMITED, KRM Tower. 7th Floor, No. 1, Harrington Road, Chetpet, Chennai-600031, Tamilnadu, INDIA.";

function drawPageFooter(params: {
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
  doc.setTextColor(17, 17, 17);
  doc.text(footerLabel || DEFAULT_REGISTERED_OFFICE, pageWidth / 2, pageHeight - 28, {
    align: "center",
  });
  doc.setFontSize(8);
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - marginX, pageHeight - 14, {
    align: "right",
  });
}

function drawTopBanner(params: {
  doc: jsPDF;
  bank: BankDTO;
  assets: PdfAssetMap;
  statementPeriod: string;
  pageWidth: number;
  marginX: number;
}): number {
  const { doc, bank, assets, statementPeriod, pageWidth, marginX } = params;
  const topY = 34;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(17, 17, 17);
  doc.text("STATEMENT OF ACCOUNT", marginX, topY);

  const logo = bank.logoPath ? assets[bank.logoPath] : undefined;
  if (logo) {
    const logoW = 92;
    const logoH = logoW * (logo.height / logo.width);
    doc.addImage(logo.dataUrl, logo.format, pageWidth - marginX - logoW, topY - 4, logoW, logoH);
  }

  const metaRows: Array<[string, string]> = [
    ["CUSTOMER ID", bank.customerId || "-"],
    ["ACCOUNT NO", bank.accountNumber],
    ["STATEMENT PERIOD", statementPeriod],
  ];

  let y = topY + 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  for (const [label, value] of metaRows) {
    doc.text(label, marginX, y);
    doc.text(":", marginX + 102, y);
    doc.text(value, marginX + 112, y);
    y += 14;
  }

  return y + 10;
}

function drawCustomerMetadataGrid(params: {
  doc: jsPDF;
  bank: BankDTO;
  startY: number;
  marginX: number;
  contentWidth: number;
}): number {
  const { doc, bank, startY, marginX, contentWidth } = params;
  const leftColX = marginX;
  const rightColX = marginX + contentWidth * 0.51;
  const leftLabelW = 96;
  const rightLabelW = 112;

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
  doc.setFontSize(8.5);
  for (const [label, value, boldValue] of leftItems) {
    const labelLines = label.split("\n");
    const valLines = doc.splitTextToSize(value, contentWidth * 0.49 - leftLabelW - 14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 17, 17);
    doc.text(labelLines, leftColX, leftY);
    doc.text(":", leftColX + leftLabelW, leftY);

    doc.setFont("helvetica", boldValue ? "bold" : "normal");
    doc.text(valLines, leftColX + leftLabelW + 10, leftY);

    const lineCount = Math.max(labelLines.length, valLines.length);
    leftY += lineCount * 11 + 5;
  }

  let rightY = startY;
  for (const [label, value, boldValue] of rightItems) {
    const valLines = doc.splitTextToSize(value, contentWidth * 0.49 - rightLabelW - 12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 17, 17);
    doc.text(label, rightColX, rightY);
    doc.text(":", rightColX + rightLabelW, rightY);

    doc.setFont("helvetica", boldValue ? "bold" : "normal");
    doc.text(valLines, rightColX + rightLabelW + 8, rightY);
    rightY += valLines.length * 11 + 5;
  }

  return Math.max(leftY, rightY) + 8;
}

function drawSummaryBox(params: {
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
  const valueH = 20;
  const totalH = headerH + valueH;

  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.75);
  doc.rect(marginX, y, contentWidth, totalH);
  doc.line(marginX, y + headerH, marginX + contentWidth, y + headerH);
  for (let i = 1; i < 4; i++) {
    const cx = marginX + colW * i;
    doc.line(cx, y, cx, y + totalH);
  }

  const headers = ["Opening Balance", "Total Debit", "Total Credit", "Closing Balance"];
  const values = [
    formatIdfcAmount(openingBalance),
    formatIdfcAmount(totalDebits),
    formatIdfcAmount(totalCredits),
    formatIdfcAmount(endingBalance),
  ];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 17);
  headers.forEach((h, i) => {
    doc.text(h, marginX + colW * i + colW / 2, y + 13, { align: "center" });
  });

  doc.setFont("helvetica", "normal");
  values.forEach((val, i) => {
    doc.text(val, marginX + colW * (i + 1) - 4, y + headerH + 13, { align: "right" });
  });

  return y + totalH + 16;
}

function buildColumns(marginX: number, contentWidth: number): IdfcColumnSpec[] {
  const widths = [64, 62, contentWidth - 64 - 62 - 46 - 56 - 56 - 62, 46, 56, 56, 62];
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

function drawLedgerTableHeader(
  doc: jsPDF,
  cols: IdfcColumnSpec[],
  y: number,
  marginX: number,
  contentWidth: number,
): number {
  const headerH = 26;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.75);
  doc.rect(marginX, y, contentWidth, headerH);
  for (let i = 1; i < cols.length; i++) {
    doc.line(cols[i]!.x, y, cols[i]!.x, y + headerH);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 17, 17);
  for (const col of cols) {
    const lines = col.label.split("\n");
    const textY = lines.length > 1 ? y + 10 : y + 15;
    doc.text(lines, col.x + col.width / 2, textY, { align: "center" });
  }
  return y + headerH;
}

function drawOpeningBalanceRow(
  doc: jsPDF,
  cols: IdfcColumnSpec[],
  y: number,
  marginX: number,
  contentWidth: number,
  openingBalance: number,
): number {
  const rowH = 18;
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.6);
  doc.rect(marginX, y, contentWidth, rowH);
  for (let i = 1; i < cols.length; i++) {
    doc.line(cols[i]!.x, y, cols[i]!.x, y + rowH);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(17, 17, 17);
  doc.text("Opening Balance", cols[2]!.x + cols[2]!.width / 2, y + 12, { align: "center" });
  doc.text(formatIdfcAmount(openingBalance), cols[6]!.x + cols[6]!.width - 4, y + 12, {
    align: "right",
  });
  return y + rowH;
}

function drawFinalInfoPage(params: { doc: jsPDF; marginX: number; contentWidth: number }): void {
  const { doc, marginX, contentWidth } = params;
  let y = 34;

  const drawBulletSection = (heading: string, bullets: string[]): void => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(17, 17, 17);
    doc.text(heading, marginX, y);
    y += 14;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    for (const item of bullets) {
      doc.text("\u2022", marginX + 6, y);
      const lines = doc.splitTextToSize(item, contentWidth - 18);
      doc.text(lines, marginX + 16, y);
      y += lines.length * 10 + 3;
    }
    y += 6;
  };

  drawBulletSection("IMPORTANT MESSAGE", [
    "Unless you report any discrepancy immediately upon receiving this statement, the entries shown will be treated as confirmed.",
    "Closing balance includes cleared credit and overdraft limits as well as funds pending clearance, excluding any amount marked under lien.",
    "The Value Date indicates the effective date of each debit or credit entry in the account.",
    "IDFC FIRST Bank never asks for login credentials, passwords, card PINs, or CVVs via email or phone. Forward any suspicious emails to banker@idfcfirstbank.com.",
    "This is a computer-generated statement and does not require a physical signature.",
    "Eligible deposits are insured under the Deposit Insurance and Credit Guarantee Corporation (DICGC) scheme up to Rs. 5 lakh (www.dicgc.org.in).",
    "Refer to the welcome kit or https://www.idfcfirstbank.com/personal-banking/payments/cards/debit-card or call 1800 10 888 for debit card cover terms.",
  ]);

  drawBulletSection("IMPORTANT SAFETY TIPS", [
    "Avoid using any ATM that shows signs of tampering or unfamiliar attachments.",
    "Never sign blank cheques; verify all payee and amount fields before signing.",
    "Never share card numbers, PIN, CVV, OTP, or net banking User ID/password over phone calls or links.",
  ]);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("CONTACT US :", marginX, y);
  y += 13;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("Reach our Bank on Call at 1800 10 888 or banker@idfcfirstbank.com", marginX + 12, y);
  y += 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("GRIEVANCE REDRESSAL :", marginX, y);
  y += 13;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const grievanceText = doc.splitTextToSize(
    "For unresolved concerns, contact the Nodal Officer at nodaldesk@idfcfirstbank.com or 022-41652700 (Mon-Sat, excluding 2nd/4th Saturdays & holidays, 9:30 AM - 6:00 PM), or escalate to the Principal Nodal Officer at Building No. 09, 17th Floor, Gigaplex Mindspace IT-5, Airoli, Navi Mumbai - 400708 (pno@idfcfirstbank.com / 1800 209 9771).",
    contentWidth - 12,
  );
  doc.text(grievanceText, marginX + 12, y);
  y += grievanceText.length * 10 + 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("COMMONLY USED ABBREVIATIONS", marginX, y);
  y += 10;

  const col1W = 104;
  const tableW = contentWidth * 0.85;
  const col2W = tableW - col1W;
  const rowH = 12.5;

  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(0.6);
  doc.setFontSize(7.5);

  for (const [code, meaning] of ABBREVIATIONS) {
    doc.rect(marginX, y, col1W, rowH);
    doc.rect(marginX + col1W, y, col2W, rowH);
    doc.setFont("helvetica", "normal");
    doc.text(code, marginX + 4, y + 9);
    doc.text(meaning, marginX + col1W + 4, y + 9);
    y += rowH;
  }

  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("------- End of the statement -------", marginX + contentWidth / 2, y, {
    align: "center",
  });
}

export function buildIdfcBankStatementPdf(params: { bank: BankDTO; assets: PdfAssetMap }): jsPDF {
  const { bank, assets } = params;
  const ledger = computeBankLedger(bank.openingBalance, bank.transactions);
  const statementPeriod = deriveStatementPeriod(bank.transactions);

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
    title: `IDFC FIRST Bank Statement - ${bank.accountNumber}`,
    author: bank.displayName,
    creator: bank.pdfCreator,
    subject: "Statement of Account",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 24;
  const contentWidth = pageWidth - marginX * 2;
  const cols = buildColumns(marginX, contentWidth);

  const measureRowHeight = (details: string): number => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    const wrapped = doc.splitTextToSize(details, cols[2]!.width - 8);
    return Math.max(20, wrapped.length * 9.8 + 8);
  };

  // Measure Page 1 pre-table offset accurately
  const dryBannerEnd = drawTopBanner({
    doc,
    bank,
    assets,
    statementPeriod,
    pageWidth,
    marginX,
  });
  const dryMetaEnd = drawCustomerMetadataGrid({
    doc,
    bank,
    startY: dryBannerEnd,
    marginX,
    contentWidth,
  });
  const page1TableHeaderY = dryMetaEnd + 40 + 16; // summary box (40) + gap (16)
  const page1FirstRowY = page1TableHeaderY + 26 + 18; // header (26) + opening row (18)

  const page1Limit = Math.max(1, bank.page1ItemCount || 12);
  const page1Rows: typeof ledger.transactions = [];
  const remainingRows: typeof ledger.transactions = [];
  let cursorY = page1FirstRowY;

  for (let i = 0; i < ledger.transactions.length; i++) {
    const row = ledger.transactions[i]!;
    const rh = measureRowHeight(row.details);
    if (i < page1Limit && cursorY + rh <= pageHeight - 46) {
      page1Rows.push(row);
      cursorY += rh;
    } else {
      remainingRows.push(...ledger.transactions.slice(i));
      break;
    }
  }

  const extraTxnPages: Array<typeof ledger.transactions> = [];
  if (remainingRows.length > 0) {
    // Subsequent page header (104) + summary strip (56) + table header (26) ends at y = 186
    const contStartY = 186;
    let chunk: typeof ledger.transactions = [];
    let cy = contStartY;
    for (const row of remainingRows) {
      const rh = measureRowHeight(row.details);
      if (cy + rh > pageHeight - 46 && chunk.length > 0) {
        extraTxnPages.push(chunk);
        chunk = [row];
        cy = contStartY + rh;
      } else {
        chunk.push(row);
        cy += rh;
      }
    }
    if (chunk.length > 0) {
      extraTxnPages.push(chunk);
    }
  }

  // Re-initialize clean Page 1 (dry measure drew onto Page 1)
  const totalPages = 1 + extraTxnPages.length + 1; // txn pages + final info page
  const cleanDoc = new jsPDF({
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
  cleanDoc.setProperties({
    title: `IDFC FIRST Bank Statement - ${bank.accountNumber}`,
    author: bank.displayName,
    creator: bank.pdfCreator,
    subject: "Statement of Account",
  });

  const renderTxnRows = (rows: typeof ledger.transactions, startY: number): number => {
    let y = startY;
    for (const row of rows) {
      cleanDoc.setFont("helvetica", "normal");
      cleanDoc.setFontSize(7.8);
      cleanDoc.setTextColor(17, 17, 17);
      const wrappedDetails = cleanDoc.splitTextToSize(row.details, cols[2]!.width - 8);
      const rh = Math.max(20, wrappedDetails.length * 9.8 + 8);

      cleanDoc.setDrawColor(17, 17, 17);
      cleanDoc.setLineWidth(0.6);
      cleanDoc.rect(marginX, y, contentWidth, rh);
      for (let i = 1; i < cols.length; i++) {
        cleanDoc.line(cols[i]!.x, y, cols[i]!.x, y + rh);
      }

      const idfcDate = formatIdfcTxnDate(row.txnDate);
      const textTop = y + 11.5;
      cleanDoc.text(idfcDate, cols[0]!.x + 4, textTop);
      cleanDoc.text(idfcDate, cols[1]!.x + 4, textTop);
      cleanDoc.text(wrappedDetails, cols[2]!.x + 4, textTop);

      if (row.debit > 0) {
        cleanDoc.text(formatIdfcAmount(row.debit), cols[4]!.x + cols[4]!.width - 4, textTop, {
          align: "right",
        });
      }
      if (row.credit > 0) {
        cleanDoc.text(formatIdfcAmount(row.credit), cols[5]!.x + cols[5]!.width - 4, textTop, {
          align: "right",
        });
      }
      cleanDoc.text(formatIdfcAmount(row.balance), cols[6]!.x + cols[6]!.width - 4, textTop, {
        align: "right",
      });

      y += rh;
    }
    return y;
  };

  // --- PAGE 1 ---
  let y1 = drawTopBanner({
    doc: cleanDoc,
    bank,
    assets,
    statementPeriod,
    pageWidth,
    marginX,
  });
  y1 = drawCustomerMetadataGrid({
    doc: cleanDoc,
    bank,
    startY: y1,
    marginX,
    contentWidth,
  });
  y1 = drawSummaryBox({
    doc: cleanDoc,
    y: y1,
    marginX,
    contentWidth,
    openingBalance: bank.openingBalance,
    totalDebits: ledger.totalDebits,
    totalCredits: ledger.totalCredits,
    endingBalance: ledger.endingBalance,
  });
  y1 = drawLedgerTableHeader(cleanDoc, cols, y1, marginX, contentWidth);
  y1 = drawOpeningBalanceRow(cleanDoc, cols, y1, marginX, contentWidth, bank.openingBalance);
  renderTxnRows(page1Rows, y1);
  drawPageFooter({
    doc: cleanDoc,
    footerLabel: bank.footerLabel,
    pageNumber: 1,
    totalPages,
    pageWidth,
    pageHeight,
    marginX,
  });

  // --- CONTINUATION TRANSACTION PAGES ---
  extraTxnPages.forEach((chunk, idx) => {
    cleanDoc.addPage();
    const pageNumber = idx + 2;
    let yp = drawTopBanner({
      doc: cleanDoc,
      bank,
      assets,
      statementPeriod,
      pageWidth,
      marginX,
    });
    yp = drawSummaryBox({
      doc: cleanDoc,
      y: yp,
      marginX,
      contentWidth,
      openingBalance: bank.openingBalance,
      totalDebits: ledger.totalDebits,
      totalCredits: ledger.totalCredits,
      endingBalance: ledger.endingBalance,
    });
    yp = drawLedgerTableHeader(cleanDoc, cols, yp, marginX, contentWidth);
    renderTxnRows(chunk, yp);
    drawPageFooter({
      doc: cleanDoc,
      footerLabel: bank.footerLabel,
      pageNumber,
      totalPages,
      pageWidth,
      pageHeight,
      marginX,
    });
  });

  // --- FINAL TERMS & ABBREVIATIONS PAGE ---
  cleanDoc.addPage();
  drawFinalInfoPage({
    doc: cleanDoc,
    marginX,
    contentWidth,
  });
  drawPageFooter({
    doc: cleanDoc,
    footerLabel: bank.footerLabel,
    pageNumber: totalPages,
    totalPages,
    pageWidth,
    pageHeight,
    marginX,
  });

  return cleanDoc;
}
