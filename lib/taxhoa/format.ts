import { format, isValid, parse } from "date-fns";

export const TAXHOA_DATE_FORMAT = "MMMM dd, yyyy";

export function formatSalaryInr(amount: number): string {
  return `INR ${Number(amount).toLocaleString("en-IN")}`;
}

export function formatTaxhoaDate(date: Date): string {
  return format(date, TAXHOA_DATE_FORMAT);
}

export function parseTaxhoaDate(raw: string): Date | undefined {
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
