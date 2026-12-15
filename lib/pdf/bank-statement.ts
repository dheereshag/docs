import type { jsPDF } from "jspdf";
import { buildIdfcBankStatementPdf } from "./idfc-statement";
import { buildIndianBankStatementPdf } from "./indian-bank-statement";
import type { BankDTO, StatementPeriodRange } from "@/lib/types/bank";
import type { PdfAssetMap } from "./types";

export function buildBankStatementPdf(params: {
  bank: BankDTO;
  assets: PdfAssetMap;
  periodRange?: StatementPeriodRange;
}): jsPDF {
  if (params.bank.slug === "idfc") {
    return buildIdfcBankStatementPdf(params);
  }
  return buildIndianBankStatementPdf(params);
}
