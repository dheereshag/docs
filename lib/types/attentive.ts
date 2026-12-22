import type { CandidateDTO } from "./candidate";

export interface AttentiveAnnexureValues {
  basicSalary: { annual: number; monthly: number };
  houseRentAllowance: { annual: number; monthly: number };
  statutoryBonus: { annual: number; monthly: number };
  otherAllowance: { annual: number; monthly: number };
  grossCompensation: { annual: number; monthly: number };
  flexiMeal: { annual: number; monthly: number };
  flexiFuel: { annual: number; monthly: number };
  flexiGift: { annual: number; monthly: number };
  totalFbw: { annual: number; monthly: number };
  totalGrossCompensation: { annual: number; monthly: number };
  employerPf: { annual: number; monthly: number };
  gratuity: { annual: number; monthly: number };
  totalRetiral: { annual: number; monthly: number };
  fixedCtc: { annual: number; monthly: number };
  performanceVariable: { annual: number; monthly: null };
  totalCompensation: { annual: number; monthly: null };
}

export interface AttentiveAnnexureRow {
  label: string;
  annual: number | null;
  monthly: number | null;
  variant: "header" | "row" | "section" | "total" | "subtotal";
}

export interface AttentiveSettingsDTO {
  id: number;
  candidateId: number;
  candidate: CandidateDTO;
  offerDate: string;
  offerDateFormatted: string;
  referenceNo: string;
  designation: string;
  department: string;
  location: string;
  joiningDate: string;
  joiningDateFormatted: string;
  grade: string;
  annualFixedCtc: number;
  annualFixedCtcFormatted: string;
  annualFixedCtcWords: string;
  performanceBonus: number;
  performanceBonusFormatted: string;
  performanceBonusWords: string;
  flexiMealInr: number;
  flexiFuelInr: number;
  flexiGiftInr: number;
  probationMonths: number;
  annexure: AttentiveAnnexureValues;
  annexureRows: AttentiveAnnexureRow[];
  companyName: string;
  companyAddressLine1: string;
  companyAddressLine2: string;
  signatoryName: string;
  signatoryTitle: string;
  headerSlateHex: string;
  footerGoldHex: string;
  joiningDocuments: string[];
  noteItems: string[];
  flexiNoteSubItems: string[];
  termsAndConditions: Array<{ label?: string; text: string }>;
  pdfAuthor: string;
  pdfCreator: string;
  pdfSubject: string;
}
