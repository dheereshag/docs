import { describe, expect, it } from "vitest";
import {
  deriveOfferDeadline,
  formatSalaryInr,
  formatTaxhoaDate,
  isStrictlyLaterTaxhoaDate,
  nextCalendarDay,
  parseTaxhoaDate,
  pickWorkingHoursCreationDate,
} from "@/lib/taxhoa/format";

describe("TaxHoa formatters", () => {
  it("parses, formats, and derives 3-day offer deadline", () => {
    const parsed = parseTaxhoaDate("June 05, 2025");
    expect(parsed).toBeInstanceOf(Date);
    if (parsed) {
      expect(formatTaxhoaDate(parsed)).toBe("June 05, 2025");
    }
    expect(parseTaxhoaDate("not-a-date")).toBeUndefined();
    expect(parseTaxhoaDate(undefined)).toBeUndefined();
    expect(parseTaxhoaDate(null)).toBeUndefined();
    expect(deriveOfferDeadline("June 05, 2025")).toBe("June 08, 2025");
    expect(deriveOfferDeadline("June 29, 2025")).toBe("July 02, 2025");
    expect(deriveOfferDeadline(undefined)).toBe("");
    expect(formatSalaryInr(92000)).toBe("INR 92,000");
  });

  it("samples creation timestamps strictly within 10:00:00–18:59:59 working hours", () => {
    const base = new Date(2025, 5, 5);
    const minTime = pickWorkingHoursCreationDate(base, () => 0);
    expect(minTime.getFullYear()).toBe(2025);
    expect(minTime.getMonth()).toBe(5);
    expect(minTime.getDate()).toBe(5);
    expect([minTime.getHours(), minTime.getMinutes(), minTime.getSeconds()]).toEqual([10, 0, 0]);

    const maxTime = pickWorkingHoursCreationDate(base, () => 0.99999);
    expect(maxTime.getFullYear()).toBe(2025);
    expect(maxTime.getMonth()).toBe(5);
    expect(maxTime.getDate()).toBe(5);
    expect([maxTime.getHours(), maxTime.getMinutes(), maxTime.getSeconds()]).toEqual([18, 59, 59]);
  });

  it("computes next calendar day and checks strict chronological ordering", () => {
    const next = nextCalendarDay("June 10, 2024");
    expect(next ? formatTaxhoaDate(next) : undefined).toBe("June 11, 2024");
    expect(nextCalendarDay(null)).toBeUndefined();
    expect(nextCalendarDay("")).toBeUndefined();

    expect(isStrictlyLaterTaxhoaDate("June 11, 2024", "June 10, 2024")).toBe(true);
    expect(isStrictlyLaterTaxhoaDate("June 10, 2024", "June 10, 2024")).toBe(false);
    expect(isStrictlyLaterTaxhoaDate("June 09, 2024", "June 10, 2024")).toBe(false);
  });
});
