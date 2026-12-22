import { describe, expect, it } from "vitest";
import {
  computeAttentiveAnnexure,
  formatAttentiveJoiningDate,
  formatAttentiveOfferDate,
  formatIndianNumber,
  numberToIndianWords,
} from "@/lib/attentive/format";

describe("Attentive CTC formula and formatters", () => {
  it("reproduces every annual and monthly integer from Annexure-1", () => {
    const a = computeAttentiveAnnexure({
      annualFixedCtc: 1900000,
      performanceBonus: 100000,
      flexiMealInr: 0,
      flexiFuelInr: 0,
      flexiGiftInr: 0,
    });
    expect(a.basicSalary).toEqual({ annual: 950000, monthly: 79167 });
    expect(a.houseRentAllowance).toEqual({ annual: 475000, monthly: 39583 });
    expect(a.statutoryBonus).toEqual({ annual: 79135, monthly: 6595 });
    expect(a.otherAllowance).toEqual({ annual: 328592, monthly: 27383 });
    expect(a.grossCompensation).toEqual({ annual: 1832727, monthly: 152728 });
    expect(a.flexiMeal).toEqual({ annual: 0, monthly: 0 });
    expect(a.flexiFuel).toEqual({ annual: 0, monthly: 0 });
    expect(a.flexiGift).toEqual({ annual: 0, monthly: 0 });
    expect(a.totalFbw).toEqual({ annual: 0, monthly: 0 });
    expect(a.totalGrossCompensation).toEqual({ annual: 1832727, monthly: 152728 });
    expect(a.employerPf).toEqual({ annual: 21600, monthly: 1800 });
    expect(a.gratuity).toEqual({ annual: 45673, monthly: 3806 });
    expect(a.totalRetiral).toEqual({ annual: 67273, monthly: 5606 });
    expect(a.fixedCtc).toEqual({ annual: 1900000, monthly: 158334 });
    expect(a.performanceVariable).toEqual({ annual: 100000, monthly: null });
    expect(a.totalCompensation).toEqual({ annual: 2000000, monthly: null });
  });

  it("formats Indian currency, words, offer date, and ordinal joining date", () => {
    expect(formatIndianNumber(1900000)).toBe("19,00,000");
    expect(numberToIndianWords(1900000)).toBe("Nineteen Lakh");
    expect(numberToIndianWords(100000)).toBe("One Lakh");
    expect(formatAttentiveOfferDate("December 15, 2023")).toBe("15-Dec-2023");
    expect(formatAttentiveJoiningDate("December 18, 2023")).toBe("18th December 2023");
    expect(formatAttentiveJoiningDate("June 01, 2024")).toBe("1st June 2024");
    expect(formatAttentiveJoiningDate("June 12, 2024")).toBe("12th June 2024");
  });
});
