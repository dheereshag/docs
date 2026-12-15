import type { TaxhoaDocumentBlock, TaxhoaTextRun } from "./letter-content";
import type { TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

export function buildOfferLetterBlocks(
  taxhoa: TaxhoaSettingsDTO,
  metrics: {
    body: { fontSize: number; lineHeight: number };
    gap: { md: number; lg: number };
  },
): TaxhoaDocumentBlock[] {
  const { candidate } = taxhoa;
  const { body, gap } = metrics;
  const para = (runs: TaxhoaTextRun[], spaceAfter: number = gap.md): TaxhoaDocumentBlock => ({
    kind: "paragraph",
    runs,
    spaceAfter,
    ...body,
  });

  return [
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
    para([{ text: "e. Employment Terms:", bold: true }, { text: ` ${taxhoa.employmentTerms}` }]),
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
  ];
}

export function buildExperienceLetterBlocks(
  taxhoa: TaxhoaSettingsDTO,
  metrics: {
    bodyRelaxed: { fontSize: number; lineHeight: number };
    gap: { lg: number; xl: number };
  },
): TaxhoaDocumentBlock[] {
  const { candidate } = taxhoa;
  const { bodyRelaxed, gap } = metrics;
  const relaxed = (runs: TaxhoaTextRun[], spaceAfter: number = gap.lg): TaxhoaDocumentBlock => ({
    kind: "paragraph",
    runs,
    spaceAfter,
    ...bodyRelaxed,
  });

  return [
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
  ];
}

export function buildRelievingLetterBlocks(
  taxhoa: TaxhoaSettingsDTO,
  metrics: {
    bodyRelaxed: { fontSize: number; lineHeight: number };
    gap: { lg: number; xl: number };
  },
): TaxhoaDocumentBlock[] {
  const { candidate } = taxhoa;
  const { bodyRelaxed, gap } = metrics;
  const relaxed = (runs: TaxhoaTextRun[], spaceAfter: number = gap.lg): TaxhoaDocumentBlock => ({
    kind: "paragraph",
    runs,
    spaceAfter,
    ...bodyRelaxed,
  });

  return [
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
}
