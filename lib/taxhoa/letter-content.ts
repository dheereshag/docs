import { formatCandidateCityStatePin } from "@/lib/candidates/format";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

/**
 * Single spacing + type scale (in PDF points; 1pt = 1px in the preview at 100%).
 * Both the HTML preview and the jsPDF renderer read from here so they stay in sync.
 * Every text line is laid out as a box of `lineHeight` with the glyphs centred in it.
 */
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

/** Top of the first content line (below the header rule). */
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

const { body, bodyRelaxed, gap } = TAXHOA_LAYOUT;

function para(
  runs: TaxhoaTextRun[],
  spaceAfter: number = gap.md,
  metrics: { fontSize: number; lineHeight: number } = body,
): TaxhoaDocumentBlock {
  return { kind: "paragraph", runs, spaceAfter, ...metrics };
}

function relaxed(runs: TaxhoaTextRun[], spaceAfter: number = gap.lg): TaxhoaDocumentBlock {
  return para(runs, spaceAfter, bodyRelaxed);
}

export function buildTaxhoaLetterDocument(
  letter: TaxhoaLetterDTO,
  taxhoa: TaxhoaSettingsDTO,
): TaxhoaLetterDocument {
  const { candidate } = taxhoa;
  const headerDate = letter.slug === "offer" ? taxhoa.offerDate : taxhoa.issueDate;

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
      blocks: [
        para([
          {
            text: `Following our discussions, ${taxhoa.companyShort} is pleased to offer you the position of `,
          },
          { text: candidate.role, bold: true },
          { text: " under the terms outlined below:" },
        ]),
        para([
          { text: "a. Position & Reporting:", bold: true },
          {
            text: ` You will join as ${candidate.role}, reporting to the Founder. This is a full-time remote role. Your start date will be `,
          },
          { text: taxhoa.joiningDate, bold: true },
          { text: "." },
        ]),
        para([
          { text: "b. Compensation:", bold: true },
          { text: " Your consolidated compensation will be " },
          { text: taxhoa.formattedSalaryInr, bold: true },
          {
            text: " per month, payable monthly in arrears, subject to standard statutory deductions if applicable.",
          },
        ]),
        para([{ text: "c. Working Hours:", bold: true }, { text: ` ${taxhoa.workingHours}` }]),
        {
          kind: "bullets",
          label: "d. Benefits:",
          items: taxhoa.benefits,
          spaceAfter: gap.md,
          ...body,
        },
        para([
          { text: "e. Employment Terms:", bold: true },
          { text: ` ${taxhoa.employmentTerms}` },
        ]),
        para(
          [
            {
              text: "Please confirm your acceptance of this offer by signing below and returning a signed copy on or before ",
            },
            { text: taxhoa.offerDeadline, bold: true },
            { text: ". We look forward to working with you." },
          ],
          gap.lg,
        ),
      ],
      closing: "Sincerely,",
      dualSignatory: true,
    };
  }

  const blocks: TaxhoaDocumentBlock[] =
    letter.slug === "experience"
      ? [
          relaxed([
            { text: "This letter confirms that " },
            { text: candidate.fullName, bold: true },
            { text: " worked as a " },
            { text: candidate.role, bold: true },
            { text: " at " },
            { text: taxhoa.companyShort, bold: true },
            { text: " from " },
            { text: `${taxhoa.joiningDate}, to ${taxhoa.relievingDate}`, bold: true },
            { text: "." },
          ]),
          relaxed([
            {
              text: `During his tenure, ${candidate.firstName} led development projects and designed core backend services from the ground up. He worked effectively with the engineering team, handled technical challenges with clarity, and consistently met project goals.`,
            },
          ]),
          relaxed(
            [
              {
                text: "His conduct and work performance remained in good standing throughout his employment. We appreciate his efforts and wish him the very best in his future endeavors.",
              },
            ],
            gap.xl,
          ),
        ]
      : [
          relaxed([
            { text: "This letter certifies that " },
            { text: candidate.fullName, bold: true },
            { text: " was employed as a " },
            { text: candidate.role, bold: true },
            { text: " at " },
            { text: taxhoa.companyShort, bold: true },
            { text: " from " },
            { text: `${taxhoa.joiningDate}, to ${taxhoa.relievingDate}`, bold: true },
            { text: "." },
          ]),
          relaxed([
            {
              text: `During his time with the company, ${candidate.firstName} delivered key engineering projects, worked closely with clients to address their requirements, and maintained strong working relationships across teams.`,
            },
          ]),
          relaxed(
            [
              { text: "He was officially relieved of his duties at the close of business on " },
              { text: taxhoa.relievingDate, bold: true },
              {
                text: ". We appreciate his contributions and wish him continued success in his career.",
              },
            ],
            gap.xl,
          ),
        ];

  return {
    slug: letter.slug,
    headerDate,
    headingTitle: letter.subject,
    salutation: "To Whom It May Concern,",
    blocks,
    closing: "Sincerely,",
    dualSignatory: false,
  };
}
