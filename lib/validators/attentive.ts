import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";
import { computeAttentiveAnnexure } from "@/lib/attentive/format";
import { isStrictlyLaterTaxhoaDate, parseTaxhoaDate } from "@/lib/taxhoa/format";

function requiredText(label: string) {
  return z
    .string({ error: `${label} is required` })
    .overwrite(collapseWhitespace)
    .min(1, { error: `${label} is required` });
}

function requiredDate(label: string) {
  return z
    .string({ error: `${label} is required` })
    .overwrite(collapseWhitespace)
    .min(1, { error: `${label} is required` })
    .refine((val) => parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

function nonNegativeInr(label: string) {
  return z
    .number({ error: `${label} must be a number` })
    .int({ error: `${label} must be a whole number` })
    .min(0, { error: `${label} cannot be negative` })
    .max(100000000, { error: `${label} exceeds limit` });
}

export const attentiveSettingsSchema = z
  .object({
    id: z.int().positive(),
    candidateId: z
      .int({ error: "Candidate is required" })
      .positive({ error: "Candidate is required" }),
    offerDate: requiredDate("Offer date"),
    referenceNo: requiredText("Reference number"),
    designation: requiredText("Designation"),
    department: requiredText("Department"),
    location: requiredText("Location"),
    joiningDate: requiredDate("Date of joining"),
    grade: requiredText("Grade"),
    annualFixedCtc: z
      .number({ error: "Annual Fixed CTC must be a number" })
      .int({ error: "Annual Fixed CTC must be a whole number" })
      .min(100000, { error: "Annual Fixed CTC must be at least INR 1,00,000" })
      .max(100000000, { error: "Annual Fixed CTC exceeds limit" }),
    performanceBonus: nonNegativeInr("Performance bonus"),
    flexiMealInr: nonNegativeInr("Meal wallet"),
    flexiFuelInr: nonNegativeInr("Fuel wallet"),
    flexiGiftInr: nonNegativeInr("Gift wallet"),
    probationMonths: z
      .int({ error: "Probation months must be a whole number" })
      .min(0, { error: "Probation months cannot be negative" })
      .max(24, { error: "Probation months exceeds limit" }),
  })
  .check((ctx) => {
    const val = ctx.value;
    if (
      parseTaxhoaDate(val.offerDate) &&
      parseTaxhoaDate(val.joiningDate) &&
      !isStrictlyLaterTaxhoaDate(val.joiningDate, val.offerDate)
    ) {
      ctx.issues.push({
        code: "custom",
        input: val.joiningDate,
        path: ["joiningDate"],
        message: "Date of joining must be strictly later than offer date",
      });
    }

    const breakdown = computeAttentiveAnnexure(val);
    if (breakdown.otherAllowance.annual < 0) {
      ctx.issues.push({
        code: "custom",
        input: val.flexiMealInr + val.flexiFuelInr + val.flexiGiftInr,
        path: ["annualFixedCtc"],
        message:
          "Fixed CTC is too low to cover statutory components and selected Flexi Benefit Wallets",
      });
    }
  });

export type AttentiveSettingsFormValues = z.input<typeof attentiveSettingsSchema>;
