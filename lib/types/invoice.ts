import type { CandidateDTO } from "./candidate";

export interface InvoiceSettingsDTO {
  id: number;
  candidateId: number;
  candidate: CandidateDTO;
  buyerCompany: string;
  buyerAddress: string;
  buyerTaxId: string;
  slipCount: number;
  lastMonthYear: number;
  lastMonthMonth: number;
  lastMonthDay: number;
  prefix: string;
  defaultBaseInvoiceNumber: number;
  minStep: number;
  maxStep: number;
  companyName: string;
  companyAddress: string;
  pdfTitle: string;
  pdfAuthor: string;
  pdfCreator: string;
  pdfProducer: string;
  pdfSubject: string;
}

export interface InvoiceSlipDTO {
  id: number;
  settingsId: number;
  candidateId: number;
  sortOrder: number;
  invoiceNo: string;
  monthLabel: string;
  buyer: string;
  issueDate: string;
  dueDate: string;
  paymentDate: string;
  dueDateIso: string;
  exchangeRate: number;
  metadataDateIso: string;
  amountInr: string;
  rateText: string;
  amountUsd: string;
}

export interface SlipGeneratorInput {
  count: number;
  endYear: number;
  endMonth: number;
  dueDay: number;
  monthlyAmountInr?: number;
  prefix?: string;
  baseInvoiceNumber?: number;
  minStep?: number;
  maxStep?: number;
  buyer?: string;
  defaultExchangeRate?: number;
  seed?: number | string | null;
}

export interface GeneratedSlipDraft {
  sortOrder: number;
  invoiceNo: string;
  monthLabel: string;
  buyer: string;
  issueDate: string;
  dueDate: string;
  paymentDate: string;
  dueDateIso: string;
  exchangeRate: number;
  amountInr: number;
  amountUsd: number;
  metadataDateIso: string;
}
