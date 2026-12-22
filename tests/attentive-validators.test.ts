import { describe, expect, it } from "vitest";
import { attentiveSettingsSchema } from "@/lib/validators/attentive";

const VALID_ATTENTIVE = {
  id: 1,
  candidateId: 2,
  offerDate: "December 15, 2023",
  referenceNo: "372",
  designation: "Software Engineer-I (Backend)",
  department: "Technology Department",
  location: "New Delhi",
  joiningDate: "December 18, 2023",
  grade: "L-3A Grade",
  addressOverride: "C/O: Arun Kumar Agarwal,\nAgra - 282010",
  annualFixedCtc: 1900000,
  performanceBonus: 100000,
  flexiMealInr: 0,
  flexiFuelInr: 0,
  flexiGiftInr: 0,
  probationMonths: 2,
};

describe("Attentive Zod 4 settings validation", () => {
  it("accepts valid Attentive offer payloads and collapses whitespace", () => {
    const res = attentiveSettingsSchema.safeParse({
      ...VALID_ATTENTIVE,
      designation: "  Software   Engineer-I (Backend) ",
      addressOverride: "Line   1  \n\n  Line   2 ",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.designation).toBe("Software Engineer-I (Backend)");
      expect(res.data.addressOverride).toBe("Line 1\nLine 2");
    }
  });

  it("rejects joiningDate <= offerDate and excessive Flexi Benefit Wallets", () => {
    const sameDate = attentiveSettingsSchema.safeParse({
      ...VALID_ATTENTIVE,
      joiningDate: "December 15, 2023",
    });
    expect(sameDate.success).toBe(false);
    if (!sameDate.success) {
      expect(sameDate.error.issues[0]?.path).toEqual(["joiningDate"]);
    }

    const excessiveFlexi = attentiveSettingsSchema.safeParse({
      ...VALID_ATTENTIVE,
      annualFixedCtc: 500000,
      flexiMealInr: 400000,
    });
    expect(excessiveFlexi.success).toBe(false);
    if (!excessiveFlexi.success) {
      expect(excessiveFlexi.error.issues[0]?.path).toEqual(["annualFixedCtc"]);
    }
  });
});
