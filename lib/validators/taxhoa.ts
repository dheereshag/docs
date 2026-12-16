import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";
import { parseTaxhoaDate } from "@/lib/taxhoa/format";

function requiredTaxhoaDate(label: string) {
  return z
    .string({ error: `${label} is required` })
    .overwrite(collapseWhitespace)
    .min(1, { error: `${label} is required` })
    .refine((val) => parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

export const taxhoaSettingsSchema = z.object({
  id: z.int().positive(),
  candidateId: z
    .int({ error: "Candidate is required" })
    .positive({ error: "Candidate is required" }),
  offerReleaseDate: requiredTaxhoaDate("Offer release date"),
  offerCompensationInr: z
    .number({ error: "Offer salary must be a number" })
    .int({ error: "Offer salary must be a whole number in INR" })
    .min(1000, { error: "Offer salary must be at least INR 1,000" })
    .max(100000000, { error: "Offer salary exceeds limit" }),
  joiningDate: requiredTaxhoaDate("Joining date"),
  relievingDate: requiredTaxhoaDate("Relieving date"),
  issueDate: requiredTaxhoaDate("Issue date"),
});

export type TaxhoaSettingsFormValues = z.input<typeof taxhoaSettingsSchema>;
