import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import { TAXHOA_FIXED } from "@/lib/taxhoa/constants";
import { deriveOfferDeadline, formatSalaryInr } from "@/lib/taxhoa/format";
import { resolveTaxhoaHikes } from "@/lib/taxhoa/hikes";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

function parseLetterSlug(slug: string): TaxhoaLetterDTO["slug"] {
  if (slug === "offer" || slug === "experience" || slug === "relieving") {
    return slug;
  }
  throw new Error(`Unsupported TaxHoa letter slug: ${slug}`);
}

export function getTaxhoaData(db: StudioDbClient = getStudioDb()): TaxhoaSettingsDTO {
  const row = db.query.taxhoaSettings
    .findFirst({
      with: {
        candidate: true,
        letters: { orderBy: { id: "asc" } },
        hikes: { orderBy: { effectiveDateIso: "asc", id: "asc" } },
      },
    })
    .sync();

  if (!row?.candidate) {
    throw new Error("TaxHoa settings missing. Run `pnpm run db:seed`.");
  }

  return {
    ...TAXHOA_FIXED,
    benefits: [...TAXHOA_FIXED.benefits],
    internshipBenefits: [...TAXHOA_FIXED.internshipBenefits],
    id: row.id,
    candidateId: row.candidateId,
    candidate: toCandidateDto(row.candidate),
    formattedSalaryInr: formatSalaryInr(row.offerCompensationInr),
    offerReleaseDate: row.offerReleaseDate,
    offerCompensationInr: row.offerCompensationInr,
    isUnpaidIntern: row.isUnpaidIntern,
    offerDeadline: deriveOfferDeadline(row.offerReleaseDate),
    joiningDate: row.joiningDate,
    relievingDate: row.relievingDate ?? null,
    issueDate: row.issueDate ?? null,
    letters: row.letters.map((l) => ({
      ...l,
      slug: parseLetterSlug(l.slug),
    })),
    hikes: resolveTaxhoaHikes({
      hikes: row.hikes,
      context: {
        offerCompensationInr: row.offerCompensationInr,
        isUnpaidIntern: row.isUnpaidIntern,
        candidateRole: row.candidate.role,
      },
    }),
  };
}
