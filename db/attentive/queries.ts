import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import { ATTENTIVE_FIXED } from "@/lib/attentive/constants";
import {
  buildAttentiveAnnexureRows,
  computeAttentiveAnnexure,
  formatAttentiveJoiningDate,
  formatAttentiveOfferDate,
  formatIndianNumber,
  numberToIndianWords,
} from "@/lib/attentive/format";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";

export function buildAttentiveDto(
  row: {
    id: number;
    candidateId: number;
    offerDate: string;
    referenceNo: string;
    designation: string;
    department: string;
    location: string;
    joiningDate: string;
    grade: string;
    annualFixedCtc: number;
    performanceBonus: number;
    flexiMealInr: number;
    flexiFuelInr: number;
    flexiGiftInr: number;
    probationMonths: number;
  },
  candidate: AttentiveSettingsDTO["candidate"],
): AttentiveSettingsDTO {
  const annexure = computeAttentiveAnnexure(row);
  return {
    ...row,
    candidate,
    offerDateFormatted: formatAttentiveOfferDate(row.offerDate),
    joiningDateFormatted: formatAttentiveJoiningDate(row.joiningDate),
    annualFixedCtcFormatted: formatIndianNumber(row.annualFixedCtc),
    annualFixedCtcWords: numberToIndianWords(row.annualFixedCtc),
    performanceBonusFormatted: formatIndianNumber(row.performanceBonus),
    performanceBonusWords: numberToIndianWords(row.performanceBonus),
    annexure,
    annexureRows: buildAttentiveAnnexureRows(annexure),
    companyName: ATTENTIVE_FIXED.companyName,
    companyAddressLine1: ATTENTIVE_FIXED.companyAddressLine1,
    companyAddressLine2: ATTENTIVE_FIXED.companyAddressLine2,
    signatoryName: ATTENTIVE_FIXED.signatoryName,
    signatoryTitle: ATTENTIVE_FIXED.signatoryTitle,
    headerSlateHex: ATTENTIVE_FIXED.headerSlateHex,
    footerGoldHex: ATTENTIVE_FIXED.footerGoldHex,
    joiningDocuments: [...ATTENTIVE_FIXED.joiningDocuments],
    noteItems: [...ATTENTIVE_FIXED.noteItems],
    flexiNoteSubItems: [...ATTENTIVE_FIXED.flexiNoteSubItems],
    termsAndConditions: ATTENTIVE_FIXED.termsAndConditions.map((t) => ({ ...t })),
    pdfAuthor: ATTENTIVE_FIXED.pdfAuthor,
    pdfCreator: ATTENTIVE_FIXED.pdfCreator,
    pdfSubject: ATTENTIVE_FIXED.pdfSubject,
  };
}

export function getAttentiveData(db: StudioDbClient = getStudioDb()): AttentiveSettingsDTO {
  const row = db.query.attentiveSettings
    .findFirst({
      with: { candidate: true },
    })
    .sync();

  if (!row?.candidate) {
    throw new Error("Attentive settings missing. Run `pnpm run db:seed`.");
  }

  return buildAttentiveDto(row, toCandidateDto(row.candidate));
}
