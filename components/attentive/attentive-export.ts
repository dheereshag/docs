import { toSafeFileSegment } from "@/lib/candidates/format";
import {
  buildAttentiveAnnexureRows,
  computeAttentiveAnnexure,
  formatAttentiveJoiningDate,
  formatAttentiveOfferDate,
  formatIndianNumber,
  numberToIndianWords,
} from "@/lib/attentive/format";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { AttentiveSettingsFormValues } from "@/lib/validators/attentive";

export type AttentiveSectionKey = "candidate" | "offer" | "flexi";

export const ATTENTIVE_FIELD_TO_SECTION: Record<string, AttentiveSectionKey> = {
  candidateId: "candidate",
  offerDate: "offer",
  referenceNo: "offer",
  designation: "offer",
  department: "offer",
  location: "offer",
  joiningDate: "offer",
  grade: "offer",
  annualFixedCtc: "offer",
  performanceBonus: "offer",
  probationMonths: "offer",
  flexiMealInr: "flexi",
  flexiFuelInr: "flexi",
  flexiGiftInr: "flexi",
};

const ATTENTIVE_ASSET_PATHS = ["/attentive/logo.png", "/attentive/signplusseal.jpg"] as const;

export function toAttentiveDefaultValues(data: AttentiveSettingsDTO): AttentiveSettingsFormValues {
  return {
    id: data.id,
    candidateId: data.candidateId,
    offerDate: data.offerDate,
    referenceNo: data.referenceNo,
    designation: data.designation,
    department: data.department,
    location: data.location,
    joiningDate: data.joiningDate,
    grade: data.grade,
    annualFixedCtc: data.annualFixedCtc,
    performanceBonus: data.performanceBonus,
    flexiMealInr: data.flexiMealInr,
    flexiFuelInr: data.flexiFuelInr,
    flexiGiftInr: data.flexiGiftInr,
    probationMonths: data.probationMonths,
  };
}

function safeNum(val: unknown, fallback: number): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

export function buildLiveAttentiveSettings(params: {
  data: AttentiveSettingsDTO;
  selectedCandidate: CandidateDTO;
  watched: Partial<AttentiveSettingsFormValues>;
}): AttentiveSettingsDTO {
  const { data, selectedCandidate, watched } = params;
  const offerDate = watched.offerDate ?? data.offerDate;
  const joiningDate = watched.joiningDate ?? data.joiningDate;
  const annualFixedCtc = safeNum(watched.annualFixedCtc, data.annualFixedCtc);
  const performanceBonus = safeNum(watched.performanceBonus, data.performanceBonus);
  const flexiMealInr = safeNum(watched.flexiMealInr, data.flexiMealInr);
  const flexiFuelInr = safeNum(watched.flexiFuelInr, data.flexiFuelInr);
  const flexiGiftInr = safeNum(watched.flexiGiftInr, data.flexiGiftInr);
  const probationMonths = safeNum(watched.probationMonths, data.probationMonths);
  const annexure = computeAttentiveAnnexure({
    annualFixedCtc,
    performanceBonus,
    flexiMealInr,
    flexiFuelInr,
    flexiGiftInr,
  });

  return {
    ...data,
    candidateId: selectedCandidate.id,
    candidate: selectedCandidate,
    offerDate,
    offerDateFormatted: formatAttentiveOfferDate(offerDate),
    referenceNo: watched.referenceNo ?? data.referenceNo,
    designation: watched.designation ?? data.designation,
    department: watched.department ?? data.department,
    location: watched.location ?? data.location,
    joiningDate,
    joiningDateFormatted: formatAttentiveJoiningDate(joiningDate),
    grade: watched.grade ?? data.grade,
    annualFixedCtc,
    annualFixedCtcFormatted: formatIndianNumber(annualFixedCtc),
    annualFixedCtcWords: numberToIndianWords(annualFixedCtc),
    performanceBonus,
    performanceBonusFormatted: formatIndianNumber(performanceBonus),
    performanceBonusWords: numberToIndianWords(performanceBonus),
    flexiMealInr,
    flexiFuelInr,
    flexiGiftInr,
    probationMonths,
    annexure,
    annexureRows: buildAttentiveAnnexureRows(annexure),
  };
}

export async function exportAttentivePdf(params: {
  data: AttentiveSettingsDTO;
  candidate: CandidateDTO;
}): Promise<string> {
  const { data, candidate } = params;
  const [{ loadBrowserAssets }, { buildAttentivePdf }] = await Promise.all([
    import("@/lib/pdf/browser-assets"),
    import("@/lib/pdf/attentive"),
  ]);
  const assets = await loadBrowserAssets([...ATTENTIVE_ASSET_PATHS]);
  const doc = buildAttentivePdf({ data, assets });
  const safeName = toSafeFileSegment(candidate.fullName);
  doc.save(`Attentive_Offer_Letter_${safeName}.pdf`);
  return "Exported Attentive Offer Letter PDF.";
}
