import { formatCandidateCityStatePin } from "@/lib/candidates/format";
import {
  buildExperienceLetterBlocks,
  buildOfferLetterBlocks,
  buildRelievingLetterBlocks,
} from "./letter-templates";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

export const TAXHOA_LAYOUT = {
  page: { width: 595, height: 842 },
  marginX: 56,
  accent: "#0f766e",
  header: {
    top: 36,
    logo: { width: 110, height: 110 * (857 / 2711) },
    taglineGap: 6,
    tagline: { fontSize: 8.5, lineHeight: 12 },
    date: { fontSize: 9.5, lineHeight: 12 },
    ruleGap: 14,
  },
  contentGap: 24,
  footer: { bottom: 36, ruleGap: 10, fontSize: 8.5, lineHeight: 12 },
  body: { fontSize: 10, lineHeight: 14.5 },
  bodyRelaxed: { fontSize: 10.5, lineHeight: 17 },
  gap: { xs: 3, sm: 8, md: 10, lg: 16, xl: 24 },
  subject: { fontSize: 12, lineHeight: 16 },
  heading: { fontSize: 20, lineHeight: 26, ruleGap: 8, ruleWidth: 40, ruleHeight: 2 },
  salutation: { fontSize: 11, lineHeight: 16 },
  bulletIndent: 14,
  signature: {
    topGap: 8,
    seal: { width: 54, height: 54 },
    sign: { width: 42 * (128 / 94), height: 42 },
    candidateSign: { width: 42 * (1101 / 682), height: 42 },
    imageGap: 10,
    nameGap: 10,
    name: { fontSize: 10.5, lineHeight: 14 },
    meta: { fontSize: 9, lineHeight: 13 },
    candidateColumnWidth: 150,
  },
} as const;

export const TAXHOA_HEADER_RULE_Y =
  TAXHOA_LAYOUT.header.top +
  TAXHOA_LAYOUT.header.logo.height +
  TAXHOA_LAYOUT.header.taglineGap +
  TAXHOA_LAYOUT.header.tagline.lineHeight +
  TAXHOA_LAYOUT.header.ruleGap;
export const TAXHOA_CONTENT_TOP = TAXHOA_HEADER_RULE_Y + TAXHOA_LAYOUT.contentGap;

export interface TaxhoaTextRun {
  text: string;
  bold?: boolean;
}

interface TaxhoaTextMetrics {
  fontSize: number;
  lineHeight: number;
  spaceAfter: number;
}

export type TaxhoaDocumentBlock =
  | ({ kind: "paragraph"; runs: TaxhoaTextRun[] } & TaxhoaTextMetrics)
  | ({ kind: "bullets"; label: string; items: string[] } & TaxhoaTextMetrics);

export interface TaxhoaLetterDocument {
  slug: TaxhoaLetterDTO["slug"];
  headerDate: string;
  recipientLines?: string[];
  subjectBanner?: {
    prefix: string;
    highlight: string;
  };
  headingTitle?: string;
  salutation: string;
  blocks: TaxhoaDocumentBlock[];
  closing: string;
  dualSignatory: boolean;
}

export function buildTaxhoaLetterDocument(
  letter: TaxhoaLetterDTO,
  taxhoa: TaxhoaSettingsDTO,
): TaxhoaLetterDocument {
  const { candidate } = taxhoa;
  const headerDate = letter.slug === "offer" ? taxhoa.offerDate : taxhoa.issueDate;
  const { body, bodyRelaxed, gap } = TAXHOA_LAYOUT;

  if (letter.slug === "offer") {
    return {
      slug: "offer",
      headerDate,
      recipientLines: [
        "To,",
        candidate.fullName,
        candidate.addressLine1,
        formatCandidateCityStatePin(candidate),
      ],
      subjectBanner: {
        prefix: "Subject: ",
        highlight: "Offer of Employment",
      },
      salutation: `Dear ${candidate.firstName},`,
      blocks: buildOfferLetterBlocks(taxhoa, { body, gap }),
      closing: "Sincerely,",
      dualSignatory: true,
    };
  }

  return {
    slug: letter.slug,
    headerDate,
    headingTitle: letter.subject,
    salutation: "To Whom It May Concern,",
    blocks:
      letter.slug === "experience"
        ? buildExperienceLetterBlocks(taxhoa, { bodyRelaxed, gap })
        : buildRelievingLetterBlocks(taxhoa, { bodyRelaxed, gap }),
    closing: "Sincerely,",
    dualSignatory: false,
  };
}
