import { getStudioDb, type StudioDbClient } from "../index";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

function parseLetterSlug(slug: string): TaxhoaLetterDTO["slug"] {
  if (slug === "offer" || slug === "experience" || slug === "relieving") {
    return slug;
  }
  throw new Error(`Unsupported TaxHoa letter slug: ${slug}`);
}

function parseJsonStringArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function getTaxhoaData(db: StudioDbClient = getStudioDb()): TaxhoaSettingsDTO {
  const row = db.query.taxhoaSettings
    .findFirst({
      with: {
        candidate: true,
        letters: { orderBy: { id: "asc" } },
      },
    })
    .sync();

  if (!row?.candidate) {
    throw new Error("TaxHoa settings missing. Run `pnpm run db:seed`.");
  }

  return {
    id: row.id,
    candidateId: row.candidateId,
    candidate: row.candidate,
    company: row.company,
    companyShort: row.companyShort,
    founderName: row.founderName,
    founderTitle: row.founderTitle,
    formattedSalaryInr: formatSalaryInr(row.candidate.monthlyCompensationInr),
    offerDate: row.offerDate,
    offerDeadline: row.offerDeadline,
    joiningDate: row.joiningDate,
    relievingDate: row.relievingDate,
    issueDate: row.issueDate,
    brandTagline: row.brandTagline,
    orgAddress: row.orgAddress,
    supportEmail: row.supportEmail,
    workingHours: row.workingHours,
    benefits: parseJsonStringArray(row.benefitsJson),
    employmentTerms: row.employmentTerms,
    pdfAuthor: row.pdfAuthor,
    pdfCreator: row.pdfCreator,
    pdfProducer: row.pdfProducer,
    letters: row.letters.map((l) => ({
      ...l,
      slug: parseLetterSlug(l.slug),
    })),
  };
}
