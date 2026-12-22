import { formatHikePercent, formatSalaryInr } from "./format";
import type { TaxhoaDocumentBlock, TaxhoaTableRow, TaxhoaTextRun } from "./letter-content";
import type { TaxhoaHikeDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

export function buildOfferLetterBlocks(
  taxhoa: TaxhoaSettingsDTO,
  metrics: {
    body: { fontSize: number; lineHeight: number };
    gap: { md: number; lg: number };
  },
): TaxhoaDocumentBlock[] {
  const { candidate, isUnpaidIntern } = taxhoa;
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
        text: isUnpaidIntern
          ? `Following our discussions, ${taxhoa.companyShort} is pleased to offer you an unpaid internship as `
          : `Following our discussions, ${taxhoa.companyShort} is pleased to offer you the position of `,
      },
      { text: candidate.role, bold: true },
      { text: " under the terms outlined below:" },
    ]),
    para([
      { text: "a. Position & Reporting:", bold: true },
      {
        text: isUnpaidIntern
          ? ` You will join as ${candidate.role}, reporting to the Founder. This is a remote, unpaid internship position. Your start date will be `
          : ` You will join as ${candidate.role}, reporting to the Founder. This is a full-time remote role. Your start date will be `,
      },
      { text: taxhoa.joiningDate, bold: true },
      { text: "." },
    ]),
    para(
      isUnpaidIntern
        ? [
            { text: "b. Compensation:", bold: true },
            {
              text: " This is an unpaid internship; no stipend or monthly compensation will be paid.",
            },
          ]
        : [
            { text: "b. Compensation:", bold: true },
            { text: " Your consolidated compensation will be " },
            { text: taxhoa.formattedSalaryInr, bold: true },
            {
              text: " per month, payable monthly in arrears, subject to standard statutory deductions if applicable.",
            },
          ],
    ),
    para([{ text: "c. Working Hours:", bold: true }, { text: ` ${taxhoa.workingHours}` }]),
    {
      kind: "bullets",
      label: "d. Benefits:",
      items: isUnpaidIntern ? taxhoa.internshipBenefits : taxhoa.benefits,
      spaceAfter: gap.md,
      ...body,
    },
    para([
      { text: isUnpaidIntern ? "e. Internship Terms:" : "e. Employment Terms:", bold: true },
      { text: ` ${isUnpaidIntern ? taxhoa.internshipTerms : taxhoa.employmentTerms}` },
    ]),
    para(
      [
        { text: "Please confirm your acceptance of this offer on or before " },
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
  if (!taxhoa.relievingDate) {
    throw new Error("Relieving date is required to build the Experience Letter.");
  }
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
  if (!taxhoa.relievingDate) {
    throw new Error("Relieving date is required to build the Relieving Letter.");
  }
  const relievingDate = taxhoa.relievingDate;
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
      { text: `${taxhoa.joiningDate}, to ${relievingDate}`, bold: true },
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
        { text: relievingDate, bold: true },
        {
          text: ". We appreciate his contributions and wish him continued success in his career.",
        },
      ],
      gap.xl,
    ),
  ];
}

export function buildHikeLetterBlocks(
  hike: TaxhoaHikeDTO,
  taxhoa: TaxhoaSettingsDTO,
  metrics: {
    body: { fontSize: number; lineHeight: number };
    gap: { md: number; lg: number };
  },
): TaxhoaDocumentBlock[] {
  const { body, gap } = metrics;
  const para = (runs: TaxhoaTextRun[], spaceAfter: number = gap.md): TaxhoaDocumentBlock => ({
    kind: "paragraph",
    runs,
    spaceAfter,
    ...body,
  });

  const hasIncrease = hike.increaseInr > 0;
  const hasPromotion = Boolean(hike.newRole);
  const fromUnpaidIntern = hike.previousCompensationSource === "unpaid-intern";

  let introRuns: TaxhoaTextRun[];
  if (hasIncrease && hasPromotion && hike.newRole) {
    introRuns = [
      {
        text: `In recognition of your contributions and performance at ${taxhoa.companyShort}, we are pleased to confirm your promotion to `,
      },
      { text: hike.newRole, bold: true },
      { text: " along with a revision to your compensation, effective " },
      { text: hike.effectiveDate, bold: true },
      { text: "." },
    ];
  } else if (hasIncrease && fromUnpaidIntern) {
    introRuns = [
      {
        text: `In recognition of your contributions during your internship at ${taxhoa.companyShort}, we are pleased to confirm your transition to paid compensation effective `,
      },
      { text: hike.effectiveDate, bold: true },
      { text: "." },
    ];
  } else if (hasIncrease) {
    introRuns = [
      {
        text: `In recognition of your contributions and continued performance at ${taxhoa.companyShort}, we are pleased to inform you that your compensation has been revised effective `,
      },
      { text: hike.effectiveDate, bold: true },
      { text: "." },
    ];
  } else if (hasPromotion && hike.newRole) {
    introRuns = [
      {
        text: `In recognition of your contributions at ${taxhoa.companyShort}, we are pleased to confirm your updated designation as `,
      },
      { text: hike.newRole, bold: true },
      { text: " effective " },
      { text: hike.effectiveDate, bold: true },
      { text: ". Your monthly compensation remains unchanged as summarized below." },
    ];
  } else {
    introRuns = [
      {
        text: `This letter confirms the compensation details recorded for your role at ${taxhoa.companyShort}, effective `,
      },
      { text: hike.effectiveDate, bold: true },
      { text: "." },
    ];
  }

  const rows: TaxhoaTableRow[] = [];
  if (hike.newRole) {
    rows.push({
      label: "Designation",
      previous: hike.previousRole,
      revised: hike.newRole,
    });
  }
  rows.push({
    label: "Monthly Compensation",
    previous: formatSalaryInr(hike.resolvedPreviousCompensationInr),
    revised: formatSalaryInr(hike.revisedCompensationInr),
    highlight: true,
  });
  rows.push({
    label: "Annualized Compensation",
    previous: formatSalaryInr(hike.previousAnnualInr),
    revised: formatSalaryInr(hike.revisedAnnualInr),
  });
  if (hasIncrease) {
    const pct = formatHikePercent(hike.increasePercent);
    rows.push({
      label: "Net Monthly Increase",
      previous: "—",
      revised:
        hike.increasePercent === null
          ? `+${formatSalaryInr(hike.increaseInr)} (${pct})`
          : `+${formatSalaryInr(hike.increaseInr)} (${pct})`,
    });
  }
  rows.push({
    label: "Effective Date",
    previous: "—",
    revised: hike.effectiveDate,
  });

  const blocks: TaxhoaDocumentBlock[] = [para(introRuns, gap.md)];

  if (hike.note) {
    blocks.push(para([{ text: hike.note }], gap.md));
  }

  blocks.push({
    kind: "table",
    columns: ["Component", "Previous", "Revised"],
    rows,
    footnote: "Payable monthly in arrears, subject to standard statutory deductions if applicable.",
    spaceAfter: gap.lg,
    ...body,
  });

  blocks.push(
    para(
      [
        {
          text: `All other terms and conditions of your engagement remain unchanged. If you have any questions regarding this revision, please reach out to `,
        },
        { text: taxhoa.supportEmail, bold: true },
        {
          text: ". We thank you for your dedication and look forward to your continued growth with us.",
        },
      ],
      gap.lg,
    ),
  );

  return blocks;
}
