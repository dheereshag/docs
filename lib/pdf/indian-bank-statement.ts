import { jsPDF } from "jspdf";
import { filterBankLedgerForPeriod } from "@/lib/bank/format";
import { formatCandidateMultilineAddress } from "@/lib/candidates/format";
import { paginateBankTransactions } from "./bank-pagination";
import {
  drawIndianBankActivityHeader,
  drawIndianBankPage1Header,
  drawIndianBankTotalsBlock,
  drawIndianBankWatermarkAndFooter,
  renderIndianBankRows,
  type IndianBankColumnSpec,
} from "./indian-bank-layout";
import type { BankDTO, StatementPeriodRange } from "@/lib/types/bank";
import type { PdfAssetMap } from "./types";

export function buildIndianBankStatementPdf(params: {
  bank: BankDTO;
  assets: PdfAssetMap;
  periodRange?: StatementPeriodRange;
}): jsPDF {
  const { bank, assets, periodRange } = params;
  const { openingBalance: periodOpeningBalance, ledger } = filterBankLedgerForPeriod(
    bank.openingBalance,
    bank.transactions,
    periodRange,
  );

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
    encryption: bank.password
      ? { userPassword: bank.password, ownerPassword: bank.password, userPermissions: ["print"] }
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

  const cols: IndianBankColumnSpec[] = [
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

  let previewLeftY = 38 + 84 + 18;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  for (const val of [
    bank.candidate.fullName,
    bank.accountType,
    bank.accountNumber,
    formatCandidateMultilineAddress(bank.candidate),
    bank.branch,
    bank.ifsc,
    bank.currency,
  ]) {
    previewLeftY += Math.max(14, doc.splitTextToSize(val, contentWidth * 0.25).length * 11 + 4);
  }
  const page1TableStartY = Math.max(previewLeftY, 38 + 84 + 18 + 3 * 15 + 14) + 18 + 12 + 22;

  const { page1Rows, extraPages } = paginateBankTransactions({
    rows: ledger.transactions,
    page1Count: Math.max(0, bank.page1ItemCount),
    page1StartY: page1TableStartY,
    contStartY: 62,
    page1BottomLimit: pageHeight - 44,
    contBottomLimit: pageHeight - 110,
    forceTrailingPageIfTight: 60,
    measureRowHeight: (details) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      return Math.max(24, doc.splitTextToSize(details, cols[1]!.width - 8).length * 11.5 + 14);
    },
  });

  const totalPages = 1 + extraPages.length;

  drawIndianBankWatermarkAndFooter({
    doc,
    bank,
    assets,
    pageNumber: 1,
    totalPages,
    pageWidth,
    pageHeight,
    marginX,
  });

  let y = drawIndianBankPage1Header({
    doc,
    bank,
    assets,
    periodOpeningBalance,
    ledger,
    pageWidth,
    marginX,
    contentWidth,
    endX,
  });

  y = drawIndianBankActivityHeader(doc, cols, y, marginX, endX);
  const afterPage1Y = renderIndianBankRows({
    doc,
    cols,
    rows: page1Rows,
    currency: bank.currency,
    startY: y,
    marginX,
    endX,
  });
  if (extraPages.length === 0) {
    drawIndianBankTotalsBlock({
      doc,
      cols,
      ledger,
      currency: bank.currency,
      startY: afterPage1Y,
      marginX,
      endX,
    });
  }

  extraPages.forEach((chunk, index) => {
    doc.addPage();
    const pageNumber = index + 2;
    drawIndianBankWatermarkAndFooter({
      doc,
      bank,
      assets,
      pageNumber,
      totalPages,
      pageWidth,
      pageHeight,
      marginX,
    });
    let py = drawIndianBankActivityHeader(doc, cols, 40, marginX, endX);
    py = renderIndianBankRows({
      doc,
      cols,
      rows: chunk,
      currency: bank.currency,
      startY: py,
      marginX,
      endX,
    });
    if (pageNumber === totalPages) {
      drawIndianBankTotalsBlock({
        doc,
        cols,
        ledger,
        currency: bank.currency,
        startY: py,
        marginX,
        endX,
      });
    }
  });

  return doc;
}
