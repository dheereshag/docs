import { formatCandidateCityStatePin } from "@/lib/candidates/format";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

export interface TaxhoaTextRun {
  text: string;
  bold?: boolean;
}

export type TaxhoaDocumentBlock =
  | {
      kind: "paragraph";
      runs: TaxhoaTextRun[];
      fontSize: number;
      lineHeight: number;
      spaceAfter: number;
      boldStyle?: "bold" | "semibold";
    }
  | {
      kind: "bullets";
      label: string;
      items: string[];
      fontSize: number;
      lineHeight: number;
      spaceAfter: number;
    };

export interface TaxhoaLetterDocument {
  slug: TaxhoaLetterDTO["slug"];
  marginX: number;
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

  if (letter.slug === "offer") {
    return {
      slug: "offer",
      marginX: 45,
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
        {
          kind: "paragraph",
          fontSize: 9.8,
          lineHeight: 14.2,
          spaceAfter: 8,
          boldStyle: "bold",
          runs: [
            {
              text: `Following our discussions, ${taxhoa.companyShort} is pleased to offer you the position of `,
            },
            { text: candidate.role, bold: true },
            { text: " under the terms outlined below:" },
          ],
        },
        {
          kind: "paragraph",
          fontSize: 9.5,
          lineHeight: 13.8,
          spaceAfter: 6,
          boldStyle: "bold",
          runs: [
            { text: "a. Position & Reporting:", bold: true },
            {
              text: ` You will join as ${candidate.role}, reporting to the Founder. This is a full-time remote role. Your start date will be `,
            },
            { text: taxhoa.joiningDate, bold: true },
            { text: "." },
          ],
        },
        {
          kind: "paragraph",
          fontSize: 9.5,
          lineHeight: 13.8,
          spaceAfter: 6,
          boldStyle: "bold",
          runs: [
            { text: "b. Compensation:", bold: true },
            { text: " Your consolidated compensation will be " },
            { text: taxhoa.formattedSalaryInr, bold: true },
            {
              text: " per month, payable monthly in arrears, subject to standard statutory deductions if applicable.",
            },
          ],
        },
        {
          kind: "paragraph",
          fontSize: 9.5,
          lineHeight: 13.8,
          spaceAfter: 6,
          boldStyle: "bold",
          runs: [{ text: "c. Working Hours:", bold: true }, { text: ` ${taxhoa.workingHours}` }],
        },
        {
          kind: "bullets",
          label: "d. Benefits:",
          items: taxhoa.benefits,
          fontSize: 9.5,
          lineHeight: 13.2,
          spaceAfter: 6,
        },
        {
          kind: "paragraph",
          fontSize: 9.5,
          lineHeight: 13.8,
          spaceAfter: 10,
          boldStyle: "bold",
          runs: [
            { text: "e. Employment Terms:", bold: true },
            { text: ` ${taxhoa.employmentTerms}` },
          ],
        },
        {
          kind: "paragraph",
          fontSize: 9.5,
          lineHeight: 14.2,
          spaceAfter: 10,
          boldStyle: "bold",
          runs: [
            {
              text: "Please confirm your acceptance of this offer by signing below and returning a signed copy on or before ",
            },
            { text: taxhoa.offerDeadline, bold: true },
            { text: ". We look forward to working with you." },
          ],
        },
      ],
      closing: "Sincerely,",
      dualSignatory: true,
    };
  }

  const blocks: TaxhoaDocumentBlock[] =
    letter.slug === "experience"
      ? [
          {
            kind: "paragraph",
            fontSize: 10.5,
            lineHeight: 17,
            spaceAfter: 13,
            boldStyle: "bold",
            runs: [
              { text: "This letter confirms that " },
              { text: candidate.fullName, bold: true },
              { text: " worked as a " },
              { text: candidate.role, bold: true },
              { text: " at " },
              { text: taxhoa.companyShort, bold: true },
              { text: " from " },
              { text: `${taxhoa.joiningDate}, to ${taxhoa.relievingDate}`, bold: true },
              { text: "." },
            ],
          },
          {
            kind: "paragraph",
            fontSize: 10.5,
            lineHeight: 17,
            spaceAfter: 13,
            runs: [
              {
                text: `During his tenure, ${candidate.firstName} led development projects and designed core backend services from the ground up. He worked effectively with the engineering team, handled technical challenges with clarity, and consistently met project goals.`,
              },
            ],
          },
          {
            kind: "paragraph",
            fontSize: 10.5,
            lineHeight: 17,
            spaceAfter: 20,
            runs: [
              {
                text: "His conduct and work performance remained in good standing throughout his employment. We appreciate his efforts and wish him the very best in his future endeavors.",
              },
            ],
          },
        ]
      : [
          {
            kind: "paragraph",
            fontSize: 10.5,
            lineHeight: 17,
            spaceAfter: 13,
            boldStyle: "bold",
            runs: [
              { text: "This letter certifies that " },
              { text: candidate.fullName, bold: true },
              { text: " was employed as a " },
              { text: candidate.role, bold: true },
              { text: " at " },
              { text: taxhoa.companyShort, bold: true },
              { text: " from " },
              { text: `${taxhoa.joiningDate}, to ${taxhoa.relievingDate}`, bold: true },
              { text: "." },
            ],
          },
          {
            kind: "paragraph",
            fontSize: 10.5,
            lineHeight: 17,
            spaceAfter: 13,
            runs: [
              {
                text: `During his time with the company, ${candidate.firstName} delivered key engineering projects, worked closely with clients to address their requirements, and maintained strong working relationships across teams.`,
              },
            ],
          },
          {
            kind: "paragraph",
            fontSize: 10.5,
            lineHeight: 17,
            spaceAfter: 20,
            boldStyle: "bold",
            runs: [
              { text: "He was officially relieved of his duties at the close of business on " },
              { text: taxhoa.relievingDate, bold: true },
              {
                text: ". We appreciate his contributions and wish him continued success in his career.",
              },
            ],
          },
        ];

  return {
    slug: letter.slug,
    marginX: 48,
    headerDate,
    headingTitle: letter.subject,
    salutation: "To Whom It May Concern,",
    blocks,
    closing: "Sincerely,",
    dualSignatory: false,
  };
}
