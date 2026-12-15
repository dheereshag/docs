import { jsPDF } from "jspdf";
import { filterBankLedgerForPeriod } from "@/lib/bank/format";
import { paginateBankTransactions } from "./bank-pagination";
import {
  drawIdfcCustomerMetadataGrid,
  drawIdfcFinalInfoPage,
  drawIdfcPageFooter,
  drawIdfcSummaryBox,
  drawIdfcTopBanner,
} from "./idfc/layout";
import {
  buildIdfcColumns,
  drawIdfcLedgerHeader,
  drawIdfcOpeningBalanceRow,
  measureIdfcTransactionRow,
  renderIdfcTransactionRows,
} from "./idfc/ledger-table";
import type { BankDTO, StatementPeriodRange } from "@/lib/types/bank";
import type { PdfAssetMap } from "./types";

function createIdfcPdfInstance(bank: BankDTO): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
    encryption: bank.password
      ? { userPassword: bank.password, ownerPassword: bank.password, userPermissions: ["print"] }
      : undefined,
  });

  doc.setProperties({
    title: `IDFC FIRST Bank Statement - ${bank.accountNumber}`,
    author: bank.displayName,
    creator: bank.pdfCreator,
    subject: "Statement of Account",
  });

  return doc;
}

export function buildIdfcBankStatementPdf(params: {
  bank: BankDTO;
  assets: PdfAssetMap;
  periodRange?: StatementPeriodRange;
}): jsPDF {
  const { bank, assets, periodRange } = params;
  const {
    openingBalance: periodOpeningBalance,
    ledger,
    statementPeriodLabel: statementPeriod,
  } = filterBankLedgerForPeriod(bank.openingBalance, bank.transactions, periodRange);

  const dryDoc = createIdfcPdfInstance(bank);
  const pageWidth = dryDoc.internal.pageSize.getWidth();
  const pageHeight = dryDoc.internal.pageSize.getHeight();
  const marginX = 20;
  const contentWidth = 552;
  const metaStartY = 136.8;
  const cols = buildIdfcColumns(marginX, contentWidth);

  const dryBannerEnd = drawIdfcTopBanner({
    doc: dryDoc,
    bank,
    assets,
    statementPeriod,
    pageWidth,
    marginX,
  });
  const dryMetaEnd = drawIdfcCustomerMetadataGrid({
    doc: dryDoc,
    bank,
    startY: metaStartY,
    marginX,
    contentWidth,
  });

  const { page1Rows, extraPages: extraTxnPages } = paginateBankTransactions({
    rows: ledger.transactions,
    page1Count: ledger.transactions.length,
    page1StartY: dryMetaEnd + 40 + 20 + 25 + 25,
    contStartY: dryBannerEnd + 40 + 20 + 25,
    page1BottomLimit: pageHeight - 42,
    contBottomLimit: pageHeight - 42,
    measureRowHeight: (details) =>
      measureIdfcTransactionRow(dryDoc, details, cols[2]!.width).rowHeight,
  });

  const totalPages = 1 + extraTxnPages.length + 1;
  const cleanDoc = createIdfcPdfInstance(bank);

  drawIdfcTopBanner({ doc: cleanDoc, bank, assets, statementPeriod, pageWidth, marginX });
  let y1 = drawIdfcCustomerMetadataGrid({
    doc: cleanDoc,
    bank,
    startY: metaStartY,
    marginX,
    contentWidth,
  });
  y1 = drawIdfcSummaryBox({
    doc: cleanDoc,
    y: y1,
    marginX,
    contentWidth,
    openingBalance: periodOpeningBalance,
    totalDebits: ledger.totalDebits,
    totalCredits: ledger.totalCredits,
    endingBalance: ledger.endingBalance,
  });
  y1 = drawIdfcLedgerHeader(cleanDoc, cols, y1, marginX, contentWidth);
  y1 = drawIdfcOpeningBalanceRow(cleanDoc, cols, y1, marginX, contentWidth, periodOpeningBalance);
  renderIdfcTransactionRows({
    doc: cleanDoc,
    cols,
    rows: page1Rows,
    startY: y1,
    marginX,
    contentWidth,
  });
  drawIdfcPageFooter({
    doc: cleanDoc,
    footerLabel: bank.footerLabel,
    pageNumber: 1,
    totalPages,
    pageWidth,
    pageHeight,
    marginX,
  });

  extraTxnPages.forEach((chunk, idx) => {
    cleanDoc.addPage();
    let yp = drawIdfcTopBanner({
      doc: cleanDoc,
      bank,
      assets,
      statementPeriod,
      pageWidth,
      marginX,
    });
    yp = drawIdfcSummaryBox({
      doc: cleanDoc,
      y: yp,
      marginX,
      contentWidth,
      openingBalance: periodOpeningBalance,
      totalDebits: ledger.totalDebits,
      totalCredits: ledger.totalCredits,
      endingBalance: ledger.endingBalance,
    });
    yp = drawIdfcLedgerHeader(cleanDoc, cols, yp, marginX, contentWidth);
    renderIdfcTransactionRows({
      doc: cleanDoc,
      cols,
      rows: chunk,
      startY: yp,
      marginX,
      contentWidth,
    });
    drawIdfcPageFooter({
      doc: cleanDoc,
      footerLabel: bank.footerLabel,
      pageNumber: idx + 2,
      totalPages,
      pageWidth,
      pageHeight,
      marginX,
    });
  });

  cleanDoc.addPage();
  drawIdfcFinalInfoPage({ doc: cleanDoc, marginX: 30, contentWidth: pageWidth - 50 });
  drawIdfcPageFooter({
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
