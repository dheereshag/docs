import type { CandidateDTO } from "./candidate";

export interface TaxhoaLetterDTO {
  id: number;
  settingsId: number;
  slug: "offer" | "experience" | "relieving";
  pdfFilePrefix: string;
  titlePrefix: string;
  subject: string;
  metadataDateIso: string;
}

export interface TaxhoaSettingsDTO {
  id: number;
  candidateId: number;
  candidate: CandidateDTO;
  company: string;
  companyShort: string;
  founderName: string;
  founderTitle: string;
  formattedSalaryInr: string;
  offerReleaseDate: string;
  offerCompensationInr: number;
  isUnpaidIntern: boolean;
  offerDeadline: string;
  joiningDate: string;
  relievingDate: string | null;
  issueDate: string | null;
  brandTagline: string;
  orgAddress: string;
  supportEmail: string;
  workingHours: string;
  benefits: string[];
  employmentTerms: string;
  internshipBenefits: string[];
  internshipTerms: string;
  pdfAuthor: string;
  pdfCreator: string;
  pdfProducer: string;
  letters: TaxhoaLetterDTO[];
}
