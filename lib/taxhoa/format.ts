import { addDays, format, isAfter, isValid, parse, startOfDay } from "date-fns";
import { toSafeFileSegment } from "@/lib/candidates/format";

export const TAXHOA_DATE_FORMAT = "MMMM dd, yyyy";
export const TAXHOA_OFFER_DEADLINE_DAYS = 3;
export const TAXHOA_HIKE_PDF_PREFIX = "Salary_Revision_Letter_";
export const TAXHOA_HIKE_SUBJECT = "Salary Revision Letter";

export function formatSalaryInr(amount: number): string {
  return `INR ${Number(amount).toLocaleString("en-IN")}`;
}

export function formatTaxhoaDate(date: Date): string {
  return format(date, TAXHOA_DATE_FORMAT);
}

export function parseTaxhoaDate(raw: string | null | undefined): Date | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (!trimmed) return undefined;

  for (const fmt of [TAXHOA_DATE_FORMAT, "MMMM d, yyyy", "yyyy-MM-dd"]) {
    const parsed = parse(trimmed, fmt, new Date());
    if (isValid(parsed) && parsed.getFullYear() >= 1900 && parsed.getFullYear() <= 2150) {
      return parsed;
    }
  }
  return undefined;
}

export function deriveOfferDeadline(offerDateStr: string | null | undefined): string {
  const safeDate = typeof offerDateStr === "string" ? offerDateStr : "";
  const parsed = parseTaxhoaDate(safeDate);
  if (!parsed) {
    return safeDate;
  }
  return formatTaxhoaDate(addDays(parsed, TAXHOA_OFFER_DEADLINE_DAYS));
}

export function pickWorkingHoursCreationDate(
  baseDate: Date,
  rng: () => number = Math.random,
): Date {
  const hour = Math.min(18, 10 + Math.floor(rng() * 9));
  const minute = Math.min(59, Math.floor(rng() * 60));
  const second = Math.min(59, Math.floor(rng() * 60));
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    hour,
    minute,
    second,
  );
}

export function nextCalendarDay(raw: string | null | undefined): Date | undefined {
  const parsed = parseTaxhoaDate(raw);
  return parsed ? addDays(startOfDay(parsed), 1) : undefined;
}

export function isStrictlyLaterTaxhoaDate(later: string, earlier: string): boolean {
  const parsedLater = parseTaxhoaDate(later);
  const parsedEarlier = parseTaxhoaDate(earlier);
  if (!parsedLater || !parsedEarlier) {
    return false;
  }
  return isAfter(startOfDay(parsedLater), startOfDay(parsedEarlier));
}

export function isOnOrBeforeTaxhoaDate(earlier: string, later: string): boolean {
  const parsedEarlier = parseTaxhoaDate(earlier);
  const parsedLater = parseTaxhoaDate(later);
  if (!parsedEarlier || !parsedLater) {
    return false;
  }
  return !isAfter(startOfDay(parsedEarlier), startOfDay(parsedLater));
}

export function toTaxhoaDateIso(raw: string | null | undefined): string | undefined {
  const parsed = parseTaxhoaDate(raw);
  return parsed ? format(parsed, "yyyy-MM-dd") : undefined;
}

export function formatHikePercent(percent: number | null): string {
  if (percent === null || !Number.isFinite(percent)) {
    return "New";
  }
  const rounded = Math.round(percent * 10) / 10;
  const formatted = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${rounded > 0 ? "+" : ""}${formatted}%`;
}

export function getTaxhoaHikePdfFileName(fullName: string, effectiveDateIso: string): string {
  return `${TAXHOA_HIKE_PDF_PREFIX}${toSafeFileSegment(fullName)}_${effectiveDateIso}.pdf`;
}
