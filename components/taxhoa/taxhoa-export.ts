import { toSafeFileSegment } from "@/lib/candidates/format";
import {
  deriveOfferDeadline,
  formatSalaryInr,
  getTaxhoaHikePdfFileName,
} from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaHikeDTO, TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import type { TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

export type TaxhoaSectionKey = "candidate" | "offer" | "tenure";

export const TAXHOA_FIELD_TO_SECTION: Record<string, TaxhoaSectionKey> = {
  candidateId: "candidate",
  isUnpaidIntern: "offer",
  offerReleaseDate: "offer",
  offerCompensationInr: "offer",
  joiningDate: "offer",
  relievingDate: "tenure",
  issueDate: "tenure",
};

const TAXHOA_ASSET_PATHS = ["/taxhoa/logo.svg", "/taxhoa/seal.png", "/taxhoa/sign.png"] as const;

export function toTaxhoaDefaultValues(taxhoa: TaxhoaSettingsDTO): TaxhoaSettingsFormValues {
  return {
    id: taxhoa.id,
    candidateId: taxhoa.candidateId,
    isUnpaidIntern: taxhoa.isUnpaidIntern,
    offerReleaseDate: taxhoa.offerReleaseDate,
    offerCompensationInr: taxhoa.offerCompensationInr,
    joiningDate: taxhoa.joiningDate,
    relievingDate: taxhoa.relievingDate,
    issueDate: taxhoa.issueDate,
  };
}

export function buildLiveTaxhoaSettings(params: {
  taxhoa: TaxhoaSettingsDTO;
  selectedCandidate: CandidateDTO;
  watched: Partial<TaxhoaSettingsFormValues>;
}): TaxhoaSettingsDTO {
  const { taxhoa, selectedCandidate, watched } = params;
  const offerReleaseDate = watched.offerReleaseDate ?? taxhoa.offerReleaseDate;
  const offerCompensationInr =
    typeof watched.offerCompensationInr === "number" &&
    Number.isFinite(watched.offerCompensationInr)
      ? watched.offerCompensationInr
      : taxhoa.offerCompensationInr;
  const relievingDate =
    "relievingDate" in watched ? (watched.relievingDate ?? null) : taxhoa.relievingDate;
  const issueDate = "issueDate" in watched ? (watched.issueDate ?? null) : taxhoa.issueDate;

  return {
    ...taxhoa,
    candidateId: selectedCandidate.id,
    candidate: selectedCandidate,
    isUnpaidIntern: watched.isUnpaidIntern ?? taxhoa.isUnpaidIntern,
    formattedSalaryInr: formatSalaryInr(offerCompensationInr),
    offerReleaseDate,
    offerCompensationInr,
    offerDeadline: deriveOfferDeadline(offerReleaseDate),
    joiningDate: watched.joiningDate ?? taxhoa.joiningDate,
    relievingDate,
    issueDate,
  };
}

export async function exportTaxhoaLettersPdf(params: {
  targets: TaxhoaLetterDTO[];
  taxhoa: TaxhoaSettingsDTO;
  candidate: CandidateDTO;
}): Promise<string> {
  const { targets, taxhoa, candidate } = params;
  const [{ loadBrowserAssets, loadBrowserTaxhoaFonts }, { buildTaxhoaPdf }] = await Promise.all([
    import("@/lib/pdf/browser-assets"),
    import("@/lib/pdf/taxhoa"),
  ]);
  const [assets, fonts] = await Promise.all([
    loadBrowserAssets([...TAXHOA_ASSET_PATHS]),
    loadBrowserTaxhoaFonts(),
  ]);
  const safeName = toSafeFileSegment(candidate.fullName);
  for (const letter of targets) {
    const doc = buildTaxhoaPdf({ letter, taxhoa, assets, fonts });
    doc.save(`${letter.pdfFilePrefix}${safeName}.pdf`);
  }
  return targets.length === 1
    ? `Exported ${targets[0]?.subject ?? "letter"} PDF.`
    : `Exported ${targets.length} TaxHoa PDFs.`;
}

export async function exportTaxhoaHikesPdf(params: {
  targets: TaxhoaHikeDTO[];
  taxhoa: TaxhoaSettingsDTO;
  candidate: CandidateDTO;
}): Promise<string> {
  const { targets, taxhoa, candidate } = params;
  const [{ loadBrowserAssets, loadBrowserTaxhoaFonts }, { buildTaxhoaHikePdf }] = await Promise.all(
    [import("@/lib/pdf/browser-assets"), import("@/lib/pdf/taxhoa")],
  );
  const [assets, fonts] = await Promise.all([
    loadBrowserAssets([...TAXHOA_ASSET_PATHS]),
    loadBrowserTaxhoaFonts(),
  ]);
  for (const hike of targets) {
    const doc = buildTaxhoaHikePdf({ hike, taxhoa, assets, fonts });
    doc.save(getTaxhoaHikePdfFileName(candidate.fullName, hike.effectiveDateIso));
  }
  return targets.length === 1
    ? `Exported hike letter effective ${targets[0]?.effectiveDate ?? ""}.`
    : `Exported ${targets.length} hike letter PDFs.`;
}
