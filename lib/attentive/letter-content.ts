import { splitAttentiveJoiningDate } from "./format";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import type { CandidateDTO } from "@/lib/types/candidate";

export interface AttentiveRun {
  text: string;
  bold?: boolean;
  sup?: boolean;
}

export const ATTENTIVE_LAYOUT = {
  page: { width: 595, height: 842 },
  logo: { x: 510.6, y: 31, width: 40.3, height: 41 },
  p1: { left: 72.7, right: 515.6, maxWidth: 442.9 },
  p2: {
    tableLeft: 57.6,
    tableRight: 546.8,
    col1Width: 301.9,
    col2Width: 89.2,
    col3Width: 97.9,
    rowHeight: 13.9,
    textLeft: 72.7,
    textRight: 515.6,
  },
  footer: { ruleLeft: 36.5, ruleRight: 557.1, ruleY: 775.3, ruleHeight: 1.8 },
  signSeal: { x: 72.2, width: 80, height: 49 },
} as const;

export function buildAttentiveIntroRuns(data: AttentiveSettingsDTO): AttentiveRun[] {
  const joined = splitAttentiveJoiningDate(data.joiningDate);
  const runs: AttentiveRun[] = [
    {
      text: "With reference to your application and subsequent interview with us, we are pleased to offer you an appointment as ",
    },
    { text: data.designation, bold: true },
    { text: " in our " },
    { text: data.department, bold: true },
    { text: " located at " },
    { text: data.location, bold: true },
    { text: ". Your date of joining will be " },
    { text: joined.day, bold: true },
  ];
  if (joined.suffix) {
    runs.push({ text: joined.suffix, bold: true, sup: true });
  }
  if (joined.monthYear) {
    runs.push({ text: ` ${joined.monthYear}`, bold: true });
  }
  runs.push({ text: "." });
  return runs;
}

export function buildAttentiveFixedCtcRuns(data: AttentiveSettingsDTO): AttentiveRun[] {
  return [
    { text: "Your " },
    { text: "Annual Fixed CTC", bold: true },
    { text: " will be " },
    {
      text: `Rs. ${data.annualFixedCtcFormatted} /- (Rupees ${data.annualFixedCtcWords} Only)`,
      bold: true,
    },
    { text: ". You will be mapped at " },
    { text: data.grade, bold: true },
    { text: " at our Global career structure. Please refer Annexure - 1 for details." },
  ];
}

export function buildAttentiveBonusRuns(data: AttentiveSettingsDTO): AttentiveRun[] {
  return [
    { text: "In addition to the above you will be eligible for annual " },
    { text: `“Performance Bonus” of Rs. ${data.performanceBonusFormatted}/-`, bold: true },
    { text: " " },
    { text: `(Rupees ${data.performanceBonusWords} Only)`, bold: true },
    {
      text: " which will be paid half yearly basis performance. Applicable Tax over and above your CTC will be borne by employee.",
    },
  ];
}

export function formatAttentiveCandidateAddressLines(
  candidate: Pick<CandidateDTO, "addressLine1" | "addressLine2" | "city" | "state" | "pinCode">,
): string[] {
  const line1 = candidate.addressLine1.trim();
  const secondParts = [candidate.addressLine2.trim(), candidate.city.trim()].filter(Boolean);
  const line2Prefix = secondParts.length > 0 ? `${secondParts.join(", ")}, ` : "";
  const line2 = `${line2Prefix}${candidate.state.trim()} - ${candidate.pinCode.trim()}`;
  return [line1 ? `${line1},` : "", line2].filter(Boolean);
}

export function formatAttentiveDocumentBullets(): Array<AttentiveRun[]> {
  return [
    [{ text: "Last 3 months salary slips or Bank statement" }],
    [
      {
        text: "Resignation Acceptance /Experience Letter / Appointment Letter / Appraisal Letter from last employer.",
      },
    ],
    [
      { text: "Educational Qualification Certificates (10" },
      { text: "th", sup: true },
      { text: " 12" },
      { text: "th", sup: true },
      { text: " Graduation, Post-Graduation)" },
    ],
    [{ text: "Recent photographs" }],
    [{ text: "Copy of Permanent Account Number (PAN) card, Aadhar Card" }],
    [{ text: "Proof of Age & Residence (copy of passport election ID card/ Driving License)" }],
    [{ text: "One Cancelled Cheque" }],
  ];
}
