import type { CandidateDTO } from "./candidate";

export interface BankTransactionDTO {
  id: number;
  bankId: number;
  invoiceId: number | null;
  sortOrder: number;
  txnDate: string;
  details: string;
  debit: number;
  credit: number;
  balance?: number;
}

export interface BankStatementHistoryDTO {
  id: number;
  bankId: number;
  candidateId: number;
  fileName: string;
  openingBalance: number;
  totalCredits: number;
  totalDebits: number;
  endingBalance: number;
  transactionCount: number;
  generatedAt: string;
}

export interface BankDTO {
  id: number;
  candidateId: number;
  candidate: CandidateDTO;
  slug: string;
  displayName: string;
  footerLabel: string;
  accountType: string;
  accountNumber: string;
  customerId: string;
  communicationAddress: string;
  emailMasked: string;
  phoneMasked: string;
  ckycMasked: string;
  nomination: string;
  branch: string;
  branchAddress: string;
  ifsc: string;
  micr: string;
  accountOpeningDate: string;
  accountStatus: string;
  currency: string;
  openingBalance: number;
  page1ItemCount: number;
  expectedTxnCount: number;
  password: string;
  logoPath: string | null;
  watermarkPath: string | null;
  pdfCreator: string;
  pdfProducer: string;
  transactions: BankTransactionDTO[];
  statementHistory: BankStatementHistoryDTO[];
}

export interface BankLedgerSummary {
  transactions: Array<BankTransactionDTO & { balance: number }>;
  totalDebits: number;
  totalCredits: number;
  endingBalance: number;
}

export type StatementPeriodPreset = "last-1m" | "last-3m" | "last-6m" | "all" | "custom";

export interface StatementPeriodRange {
  fromIso?: string;
  toIso?: string;
}
