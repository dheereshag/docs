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
  offerDeadline: string;
  joiningDate: string;
  relievingDate: string;
  issueDate: string;
  brandTagline: string;
  orgAddress: string;
  supportEmail: string;
  workingHours: string;
  benefits: string[];
  employmentTerms: string;
  pdfAuthor: string;
  pdfCreator: string;
  pdfProducer: string;
  letters: TaxhoaLetterDTO[];
}
