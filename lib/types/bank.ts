import type { CandidateDTO } from "./candidate";

export interface BankTransactionDTO {
  id: number;
  bankId: number;
  sortOrder: number;
  txnDate: string;
  details: string;
  debit: number;
  credit: number;
  balance?: number;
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
  branch: string;
  ifsc: string;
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
}

export interface BankLedgerSummary {
  transactions: Array<BankTransactionDTO & { balance: number }>;
  totalDebits: number;
  totalCredits: number;
  endingBalance: number;
}
