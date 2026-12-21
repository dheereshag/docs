import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";
import { isStrictlyLaterTaxhoaDate, parseTaxhoaDate } from "@/lib/taxhoa/format";

function requiredTaxhoaDate(label: string) {
  return z
    .string({ error: `${label} is required` })
    .overwrite(collapseWhitespace)
    .min(1, { error: `${label} is required` })
    .refine((val) => parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

function optionalTaxhoaDate(label: string) {
  return z
    .union([z.string(), z.null()])
    .overwrite((val) => {
      if (val === null) return null;
      const cleaned = collapseWhitespace(val);
      return cleaned.length === 0 ? null : cleaned;
    })
    .refine((val) => val === null || parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

export const taxhoaSettingsSchema = z
  .object({
    id: z.int().positive(),
    candidateId: z
      .int({ error: "Candidate is required" })
      .positive({ error: "Candidate is required" }),
    isUnpaidIntern: z.boolean(),
    offerReleaseDate: requiredTaxhoaDate("Offer release date"),
    offerCompensationInr: z
      .number({ error: "Offer salary must be a number" })
      .int({ error: "Offer salary must be a whole number in INR" })
      .min(0, { error: "Offer salary cannot be negative" })
      .max(100000000, { error: "Offer salary exceeds limit" }),
    joiningDate: requiredTaxhoaDate("Joining date"),
    relievingDate: optionalTaxhoaDate("Relieving date"),
    issueDate: optionalTaxhoaDate("Letter issue date"),
  })
  .check((ctx) => {
    const val = ctx.value;
    if (!val.isUnpaidIntern && val.offerCompensationInr < 1000) {
      ctx.issues.push({
        code: "custom",
        input: val.offerCompensationInr,
        path: ["offerCompensationInr"],
        message: "Offer salary must be at least INR 1,000",
      });
    }

    const offerParsed = parseTaxhoaDate(val.offerReleaseDate);
    const joiningParsed = parseTaxhoaDate(val.joiningDate);
    if (
      offerParsed &&
      joiningParsed &&
      !isStrictlyLaterTaxhoaDate(val.joiningDate, val.offerReleaseDate)
    ) {
      ctx.issues.push({
        code: "custom",
        input: val.joiningDate,
        path: ["joiningDate"],
        message: "Joining date must be strictly later than offer release date",
      });
    }

    if (val.relievingDate !== null) {
      const relievingParsed = parseTaxhoaDate(val.relievingDate);
      if (
        joiningParsed &&
        relievingParsed &&
        !isStrictlyLaterTaxhoaDate(val.relievingDate, val.joiningDate)
      ) {
        ctx.issues.push({
          code: "custom",
          input: val.relievingDate,
          path: ["relievingDate"],
          message: "Relieving date must be strictly later than joining date",
        });
      }

      if (val.issueDate === null) {
        ctx.issues.push({
          code: "custom",
          input: val.issueDate,
          path: ["issueDate"],
          message: "Letter issue date is required when relieving date is set",
        });
      } else {
        const issueParsed = parseTaxhoaDate(val.issueDate);
        if (
          relievingParsed &&
          issueParsed &&
          !isStrictlyLaterTaxhoaDate(val.issueDate, val.relievingDate)
        ) {
          ctx.issues.push({
            code: "custom",
            input: val.issueDate,
            path: ["issueDate"],
            message: "Letter issue date must be strictly later than relieving date",
          });
        }
      }
    } else if (val.issueDate !== null) {
      ctx.issues.push({
        code: "custom",
        input: val.issueDate,
        path: ["issueDate"],
        message: "Relieving date is required when letter issue date is set",
      });
    }
  });

export type TaxhoaSettingsFormValues = z.input<typeof taxhoaSettingsSchema>;
