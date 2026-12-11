import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";
import { parseTaxhoaDate } from "@/lib/taxhoa/format";

function requiredTaxhoaDate(label: string) {
  return z
    .string()
    .transform(collapseWhitespace)
    .refine((val) => val.length > 0, { error: `${label} is required` })
    .refine((val) => parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

export const taxhoaSettingsSchema = z.object({
  id: z.number().int().positive(),
  candidateId: z.number({ error: "Candidate is required" }).int().positive("Candidate is required"),
  offerDate: requiredTaxhoaDate("Offer date"),
  offerDeadline: requiredTaxhoaDate("Offer deadline"),
  joiningDate: requiredTaxhoaDate("Joining date"),
  relievingDate: requiredTaxhoaDate("Relieving date"),
  issueDate: requiredTaxhoaDate("Issue date"),
});

export type TaxhoaSettingsFormValues = z.input<typeof taxhoaSettingsSchema>;
