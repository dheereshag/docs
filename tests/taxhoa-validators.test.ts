import { describe, expect, it } from "vitest";
import {
  taxhoaHikeSchema,
  taxhoaSettingsSchema,
  validateTaxhoaHikeAgainstSettings,
} from "@/lib/validators/taxhoa";

const VALID_BASE = {
  id: 1,
  candidateId: 1,
  isUnpaidIntern: false,
  offerReleaseDate: "June 10, 2024",
  offerCompensationInr: 75000,
  joiningDate: "August 20, 2024",
  relievingDate: "May 05, 2025",
  issueDate: "September 30, 2026",
};

describe("TaxHoa Zod 4 settings validation", () => {
  it("accepts valid full timelines and unpaid ongoing offers with paired null dates", () => {
    expect(taxhoaSettingsSchema.safeParse(VALID_BASE).success).toBe(true);
    const ongoing = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      isUnpaidIntern: true,
      offerCompensationInr: 0,
      joiningDate: "June 11, 2024",
      relievingDate: null,
      issueDate: "   ",
    });
    expect(ongoing.success).toBe(true);
    if (ongoing.success) {
      expect(ongoing.data.relievingDate).toBeNull();
      expect(ongoing.data.issueDate).toBeNull();
    }
  });

  it("enforces strict chronological order and paired relieving/issue dates", () => {
    const sameJoin = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      joiningDate: "June 10, 2024",
      relievingDate: null,
      issueDate: null,
    });
    expect(sameJoin.success).toBe(false);
    if (!sameJoin.success) {
      expect(sameJoin.error.issues[0]?.path).toEqual(["joiningDate"]);
    }

    const relievingEqJoin = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      relievingDate: "August 20, 2024",
      issueDate: "August 25, 2024",
    });
    expect(relievingEqJoin.success).toBe(false);
    if (!relievingEqJoin.success) {
      expect(relievingEqJoin.error.issues[0]?.path).toEqual(["relievingDate"]);
    }

    const missingIssue = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      issueDate: null,
    });
    expect(missingIssue.success).toBe(false);
    if (!missingIssue.success) {
      expect(missingIssue.error.issues[0]?.path).toEqual(["issueDate"]);
    }

    const orphanIssue = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      relievingDate: null,
      issueDate: "May 10, 2025",
    });
    expect(orphanIssue.success).toBe(false);
    if (!orphanIssue.success) {
      expect(orphanIssue.error.issues[0]?.path).toEqual(["issueDate"]);
    }

    const invalidOffer = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      offerReleaseDate: "not-a-date",
    });
    expect(invalidOffer.success).toBe(false);
    if (!invalidOffer.success) {
      expect(invalidOffer.error.issues[0]?.path).toEqual(["offerReleaseDate"]);
    }

    const lowSalary = taxhoaSettingsSchema.safeParse({
      ...VALID_BASE,
      offerCompensationInr: 500,
    });
    expect(lowSalary.success).toBe(false);
    if (!lowSalary.success) {
      expect(lowSalary.error.issues[0]?.path).toEqual(["offerCompensationInr"]);
    }
  });
});

describe("TaxHoa hike letter validation", () => {
  const settings = {
    joiningDate: "August 20, 2024",
    relievingDate: "May 05, 2025",
    offerCompensationInr: 92000,
    isUnpaidIntern: false,
    candidateRole: "Software Engineer",
  };

  it("allows advance/retroactive letter dates, pure title changes, and unpaid intern conversion", () => {
    const parsed = taxhoaHikeSchema.safeParse({
      settingsId: 1,
      letterDate: "May 10, 2025",
      effectiveDate: "April 01, 2025",
      previousCompensationInr: "   ",
      revisedCompensationInr: 110000,
      newRole: "  Senior   Engineer ",
      note: "  Strong delivery across backend services.  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.previousCompensationInr).toBeNull();
      expect(parsed.data.newRole).toBe("Senior Engineer");
      expect(parsed.data.note).toBe("Strong delivery across backend services.");
      expect(
        validateTaxhoaHikeAgainstSettings({ hike: parsed.data, settings, existingHikes: [] }),
      ).toEqual({ ok: true, effectiveDateIso: "2025-04-01" });
    }

    const titleOnly = taxhoaHikeSchema.parse({
      settingsId: 1,
      letterDate: "April 01, 2025",
      effectiveDate: "April 01, 2025",
      previousCompensationInr: null,
      revisedCompensationInr: 92000,
      newRole: "Senior Software Engineer",
      note: "",
    });
    expect(
      validateTaxhoaHikeAgainstSettings({ hike: titleOnly, settings, existingHikes: [] }).ok,
    ).toBe(true);

    const internConversion = taxhoaHikeSchema.parse({
      settingsId: 1,
      letterDate: "October 01, 2024",
      effectiveDate: "October 01, 2024",
      previousCompensationInr: null,
      revisedCompensationInr: 45000,
      newRole: "Software Engineer",
      note: "",
    });
    expect(
      validateTaxhoaHikeAgainstSettings({
        hike: internConversion,
        settings: { ...settings, isUnpaidIntern: true },
        existingHikes: [],
      }).ok,
    ).toBe(true);
  });

  it("rejects out-of-range effective dates, salary cuts, and unchanged salary without role/note", () => {
    const beforeJoin = taxhoaHikeSchema.parse({
      settingsId: 1,
      letterDate: "August 15, 2024",
      effectiveDate: "August 20, 2024",
      previousCompensationInr: null,
      revisedCompensationInr: 100000,
    });
    expect(
      validateTaxhoaHikeAgainstSettings({ hike: beforeJoin, settings, existingHikes: [] }).ok,
    ).toBe(false);

    const afterRelieving = taxhoaHikeSchema.parse({
      settingsId: 1,
      letterDate: "May 06, 2025",
      effectiveDate: "May 06, 2025",
      previousCompensationInr: null,
      revisedCompensationInr: 100000,
    });
    expect(
      validateTaxhoaHikeAgainstSettings({ hike: afterRelieving, settings, existingHikes: [] }).ok,
    ).toBe(false);

    const salaryCut = taxhoaHikeSchema.parse({
      settingsId: 1,
      letterDate: "December 01, 2024",
      effectiveDate: "December 01, 2024",
      previousCompensationInr: null,
      revisedCompensationInr: 80000,
      note: "Attempted cut",
    });
    expect(
      validateTaxhoaHikeAgainstSettings({ hike: salaryCut, settings, existingHikes: [] }).ok,
    ).toBe(false);

    const flatNoReason = taxhoaHikeSchema.parse({
      settingsId: 1,
      letterDate: "December 01, 2024",
      effectiveDate: "December 01, 2024",
      previousCompensationInr: null,
      revisedCompensationInr: 92000,
    });
    expect(
      validateTaxhoaHikeAgainstSettings({ hike: flatNoReason, settings, existingHikes: [] }).ok,
    ).toBe(false);

    const invalidOverride = taxhoaHikeSchema.safeParse({
      settingsId: 1,
      letterDate: "December 01, 2024",
      effectiveDate: "December 01, 2024",
      previousCompensationInr: "not-a-number",
      revisedCompensationInr: 100000,
    });
    expect(invalidOverride.success).toBe(false);
  });
});
