import { describe, expect, it } from "vitest";
import {
  deriveOfferDeadline,
  formatHikePercent,
  formatSalaryInr,
  formatTaxhoaDate,
  getTaxhoaHikePdfFileName,
  isOnOrBeforeTaxhoaDate,
  isStrictlyLaterTaxhoaDate,
  nextCalendarDay,
  parseTaxhoaDate,
  pickWorkingHoursCreationDate,
  toTaxhoaDateIso,
} from "@/lib/taxhoa/format";
import { resolveHikeBaselineForDate, resolveTaxhoaHikes } from "@/lib/taxhoa/hikes";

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

    expect(isOnOrBeforeTaxhoaDate("June 09, 2024", "June 10, 2024")).toBe(true);
    expect(isOnOrBeforeTaxhoaDate("June 10, 2024", "June 10, 2024")).toBe(true);
    expect(isOnOrBeforeTaxhoaDate("June 11, 2024", "June 10, 2024")).toBe(false);

    expect(toTaxhoaDateIso("April 01, 2026")).toBe("2026-04-01");
    expect(toTaxhoaDateIso("invalid")).toBeUndefined();

    expect(formatHikePercent(null)).toBe("New");
    expect(formatHikePercent(15)).toBe("+15%");
    expect(formatHikePercent(17.4)).toBe("+17.4%");
    expect(formatHikePercent(0)).toBe("0%");

    expect(getTaxhoaHikePdfFileName("Jane Doe", "2026-04-01")).toBe(
      "Salary_Revision_Letter_Jane_Doe_2026-04-01.pdf",
    );
  });

  it("chains chronological hike baselines, overrides, promotions, and unpaid intern conversions", () => {
    const hikes = [
      {
        id: 2,
        settingsId: 1,
        letterDate: "March 25, 2026",
        effectiveDate: "April 01, 2026",
        effectiveDateIso: "2026-04-01",
        previousCompensationInr: null,
        revisedCompensationInr: 130000,
        newRole: "Staff Engineer",
        note: "Annual appraisal",
        metadataDateIso: new Date(2026, 2, 25, 11, 0, 0).toISOString(),
      },
      {
        id: 1,
        settingsId: 1,
        letterDate: "September 20, 2025",
        effectiveDate: "October 01, 2025",
        effectiveDateIso: "2025-10-01",
        previousCompensationInr: null,
        revisedCompensationInr: 108000,
        newRole: "Senior Software Engineer",
        note: null,
        metadataDateIso: new Date(2025, 8, 20, 11, 0, 0).toISOString(),
      },
    ];

    const resolved = resolveTaxhoaHikes({
      hikes,
      context: {
        offerCompensationInr: 92000,
        isUnpaidIntern: false,
        candidateRole: "Software Engineer",
      },
    });
    expect(resolved.map((h) => h.id)).toEqual([1, 2]);
    expect(resolved[0]).toMatchObject({
      resolvedPreviousCompensationInr: 92000,
      previousCompensationSource: "offer",
      increaseInr: 16000,
      increasePercent: 17.4,
      previousAnnualInr: 92000 * 12,
      revisedAnnualInr: 108000 * 12,
      previousRole: "Software Engineer",
      newRole: "Senior Software Engineer",
    });
    expect(resolved[1]).toMatchObject({
      resolvedPreviousCompensationInr: 108000,
      previousCompensationSource: "prior-hike",
      increaseInr: 22000,
      increasePercent: 20.4,
      previousRole: "Senior Software Engineer",
      newRole: "Staff Engineer",
    });

    const internConverted = resolveTaxhoaHikes({
      hikes: [
        {
          ...hikes[1],
          previousCompensationInr: null,
          revisedCompensationInr: 45000,
        },
      ],
      context: {
        offerCompensationInr: 92000,
        isUnpaidIntern: true,
        candidateRole: "Software Engineer Intern",
      },
    });
    expect(internConverted[0]).toMatchObject({
      resolvedPreviousCompensationInr: 0,
      previousCompensationSource: "unpaid-intern",
      increaseInr: 45000,
      increasePercent: null,
    });

    const overridden = resolveTaxhoaHikes({
      hikes: [{ ...hikes[1], previousCompensationInr: 100000, revisedCompensationInr: 120000 }],
      context: {
        offerCompensationInr: 92000,
        isUnpaidIntern: false,
        candidateRole: "Software Engineer",
      },
    });
    expect(overridden[0]).toMatchObject({
      resolvedPreviousCompensationInr: 100000,
      previousCompensationSource: "override",
      increasePercent: 20,
    });

    const baseline = resolveHikeBaselineForDate({
      effectiveDateIso: "2026-04-01",
      excludeHikeId: 2,
      existingHikes: hikes,
      context: {
        offerCompensationInr: 92000,
        isUnpaidIntern: false,
        candidateRole: "Software Engineer",
      },
    });
    expect(baseline).toEqual({
      autoPreviousCompensationInr: 108000,
      source: "prior-hike",
      priorEffectiveDate: "October 01, 2025",
      previousRole: "Senior Software Engineer",
    });
  });
});
