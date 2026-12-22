import { TAXHOA_HIKE_PDF_PREFIX, TAXHOA_HIKE_SUBJECT } from "./format";
import type { TaxhoaHikeDTO } from "@/lib/types/taxhoa";

export interface RawTaxhoaHike {
  id: number;
  settingsId: number;
  letterDate: string;
  effectiveDate: string;
  effectiveDateIso: string;
  previousCompensationInr: number | null;
  revisedCompensationInr: number;
  newRole: string | null;
  note: string | null;
  metadataDateIso: string;
}

export interface TaxhoaHikeChainContext {
  offerCompensationInr: number;
  isUnpaidIntern: boolean;
  candidateRole: string;
}

function compareHikeOrder(
  a: Pick<RawTaxhoaHike, "effectiveDateIso" | "id">,
  b: Pick<RawTaxhoaHike, "effectiveDateIso" | "id">,
): number {
  const dateCmp = a.effectiveDateIso.localeCompare(b.effectiveDateIso);
  return dateCmp !== 0 ? dateCmp : a.id - b.id;
}

function computeIncreasePercent(previousInr: number, increaseInr: number): number | null {
  if (previousInr <= 0) {
    return null;
  }
  return Math.round((increaseInr / previousInr) * 1000) / 10;
}

export function resolveTaxhoaHikes(params: {
  hikes: RawTaxhoaHike[];
  context: TaxhoaHikeChainContext;
}): TaxhoaHikeDTO[] {
  const { hikes, context } = params;
  const sorted = [...hikes].sort(compareHikeOrder);

  let runningComp = context.isUnpaidIntern ? 0 : context.offerCompensationInr;
  let runningSource: TaxhoaHikeDTO["previousCompensationSource"] = context.isUnpaidIntern
    ? "unpaid-intern"
    : "offer";
  let runningRole = context.candidateRole;

  return sorted.map((hike) => {
    const isOverride = hike.previousCompensationInr !== null;
    const resolvedPreviousCompensationInr = isOverride
      ? (hike.previousCompensationInr ?? 0)
      : runningComp;
    const previousCompensationSource = isOverride ? "override" : runningSource;
    const increaseInr = hike.revisedCompensationInr - resolvedPreviousCompensationInr;
    const increasePercent = computeIncreasePercent(resolvedPreviousCompensationInr, increaseInr);
    const previousRole = runningRole;

    runningComp = hike.revisedCompensationInr;
    runningSource = "prior-hike";
    if (hike.newRole) {
      runningRole = hike.newRole;
    }

    return {
      ...hike,
      resolvedPreviousCompensationInr,
      previousCompensationSource,
      increaseInr,
      increasePercent,
      previousAnnualInr: resolvedPreviousCompensationInr * 12,
      revisedAnnualInr: hike.revisedCompensationInr * 12,
      increaseAnnualInr: increaseInr * 12,
      previousRole,
      pdfFileNamePrefix: TAXHOA_HIKE_PDF_PREFIX,
      subject: TAXHOA_HIKE_SUBJECT,
    };
  });
}

export function resolveHikeBaselineForDate(params: {
  effectiveDateIso: string | undefined;
  excludeHikeId?: number;
  existingHikes: Array<
    Pick<
      RawTaxhoaHike,
      "id" | "effectiveDate" | "effectiveDateIso" | "revisedCompensationInr" | "newRole"
    >
  >;
  context: TaxhoaHikeChainContext;
}): {
  autoPreviousCompensationInr: number;
  source: "offer" | "unpaid-intern" | "prior-hike";
  priorEffectiveDate?: string;
  previousRole: string;
} {
  const { effectiveDateIso, excludeHikeId, existingHikes, context } = params;
  const candidates = existingHikes
    .filter((h) => h.id !== excludeHikeId)
    .filter((h) => !effectiveDateIso || h.effectiveDateIso < effectiveDateIso)
    .sort(compareHikeOrder);

  let previousRole = context.candidateRole;
  for (const h of candidates) {
    if (h.newRole) {
      previousRole = h.newRole;
    }
  }

  const latestPrior = candidates[candidates.length - 1];
  if (latestPrior) {
    return {
      autoPreviousCompensationInr: latestPrior.revisedCompensationInr,
      source: "prior-hike",
      priorEffectiveDate: latestPrior.effectiveDate,
      previousRole,
    };
  }

  return {
    autoPreviousCompensationInr: context.isUnpaidIntern ? 0 : context.offerCompensationInr,
    source: context.isUnpaidIntern ? "unpaid-intern" : "offer",
    previousRole,
  };
}
