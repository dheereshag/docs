import { formatCandidateCityStatePin } from "@/lib/candidates/format";
import {
  buildExperienceLetterBlocks,
  buildHikeLetterBlocks,
  buildOfferLetterBlocks,
  buildRelievingLetterBlocks,
} from "./letter-templates";
import { TAXHOA_HIKE_SUBJECT } from "./format";
import type { TaxhoaHikeDTO, TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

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
    imageGap: 10,
    nameGap: 10,
    name: { fontSize: 10.5, lineHeight: 14 },
    meta: { fontSize: 9, lineHeight: 13 },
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

export interface TaxhoaTableRow {
  label: string;
  previous: string;
  revised: string;
  highlight?: boolean;
}

export type TaxhoaDocumentBlock =
  | ({ kind: "paragraph"; runs: TaxhoaTextRun[] } & TaxhoaTextMetrics)
  | ({ kind: "bullets"; label: string; items: string[] } & TaxhoaTextMetrics)
  | ({
      kind: "table";
      columns: readonly [string, string, string];
      rows: TaxhoaTableRow[];
      footnote?: string;
    } & TaxhoaTextMetrics);

export interface TaxhoaLetterDocument {
  slug: TaxhoaLetterDTO["slug"] | "hike";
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
}

export function isTaxhoaLetterReady(
  letter: Pick<TaxhoaLetterDTO, "slug">,
  taxhoa: Pick<TaxhoaSettingsDTO, "relievingDate" | "issueDate">,
): boolean {
  if (letter.slug === "offer") {
    return true;
  }
  return Boolean(taxhoa.relievingDate && taxhoa.issueDate);
}

export function buildTaxhoaLetterDocument(
  letter: TaxhoaLetterDTO,
  taxhoa: TaxhoaSettingsDTO,
): TaxhoaLetterDocument {
  const { candidate } = taxhoa;
  const { body, bodyRelaxed, gap } = TAXHOA_LAYOUT;

  if (letter.slug === "offer") {
    return {
      slug: "offer",
      headerDate: taxhoa.offerReleaseDate,
      recipientLines: [
        "To,",
        candidate.fullName,
        candidate.addressLine1,
        formatCandidateCityStatePin(candidate),
      ],
      subjectBanner: {
        prefix: "Subject: ",
        highlight: taxhoa.isUnpaidIntern ? "Offer of Unpaid Internship" : "Offer of Employment",
      },
      salutation: `Dear ${candidate.firstName},`,
      blocks: buildOfferLetterBlocks(taxhoa, { body, gap }),
      closing: "Sincerely,",
    };
  }

  if (!isTaxhoaLetterReady(letter, taxhoa) || !taxhoa.issueDate) {
    throw new Error(
      `Relieving date and letter issue date are required to generate ${letter.subject}.`,
    );
  }

  return {
    slug: letter.slug,
    headerDate: taxhoa.issueDate,
    headingTitle: letter.subject,
    salutation: "To Whom It May Concern,",
    blocks:
      letter.slug === "experience"
        ? buildExperienceLetterBlocks(taxhoa, { bodyRelaxed, gap })
        : buildRelievingLetterBlocks(taxhoa, { bodyRelaxed, gap }),
    closing: "Sincerely,",
  };
}

export function buildTaxhoaHikeLetterDocument(
  hike: TaxhoaHikeDTO,
  taxhoa: TaxhoaSettingsDTO,
): TaxhoaLetterDocument {
  const { candidate } = taxhoa;
  const { body, gap } = TAXHOA_LAYOUT;

  return {
    slug: "hike",
    headerDate: hike.letterDate,
    recipientLines: [
      "To,",
      candidate.fullName,
      candidate.addressLine1,
      formatCandidateCityStatePin(candidate),
    ],
    subjectBanner: {
      prefix: "Subject: ",
      highlight: TAXHOA_HIKE_SUBJECT,
    },
    salutation: `Dear ${candidate.firstName},`,
    blocks: buildHikeLetterBlocks(hike, taxhoa, { body, gap }),
    closing: "Sincerely,",
  };
}
