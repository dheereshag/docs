import { addDays, format, isValid, parse } from "date-fns";

export const TAXHOA_DATE_FORMAT = "MMMM dd, yyyy";
export const TAXHOA_OFFER_DEADLINE_DAYS = 3;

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
