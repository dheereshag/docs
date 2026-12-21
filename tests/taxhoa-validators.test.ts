import { describe, expect, it } from "vitest";
import { taxhoaSettingsSchema } from "@/lib/validators/taxhoa";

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
