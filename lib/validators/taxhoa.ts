import { isBefore, startOfDay } from "date-fns";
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

export const taxhoaSettingsSchema = z
  .object({
    id: z.int().positive(),
    candidateId: z
      .int({ error: "Candidate is required" })
      .positive({ error: "Candidate is required" }),
    offerDate: requiredTaxhoaDate("Offer date"),
    joiningDate: requiredTaxhoaDate("Joining date"),
    relievingDate: requiredTaxhoaDate("Relieving date"),
    issueDate: requiredTaxhoaDate("Issue date"),
  })
  .check((ctx) => {
    const offer = parseTaxhoaDate(ctx.value.offerDate);
    const joining = parseTaxhoaDate(ctx.value.joiningDate);
    const relieving = parseTaxhoaDate(ctx.value.relievingDate);
    const issue = parseTaxhoaDate(ctx.value.issueDate);

    if (offer && joining && isBefore(startOfDay(joining), startOfDay(offer))) {
      ctx.issues.push({
        code: "custom",
        message: "Joining date cannot be earlier than offer date",
        path: ["joiningDate"],
        input: ctx.value.joiningDate,
      });
    }
    if (joining && relieving && isBefore(startOfDay(relieving), startOfDay(joining))) {
      ctx.issues.push({
        code: "custom",
        message: "Relieving date cannot be earlier than joining date",
        path: ["relievingDate"],
        input: ctx.value.relievingDate,
      });
    }
    if (relieving && issue && isBefore(startOfDay(issue), startOfDay(relieving))) {
      ctx.issues.push({
        code: "custom",
        message: "Issue date cannot be earlier than relieving date",
        path: ["issueDate"],
        input: ctx.value.issueDate,
      });
    }
  });

export type TaxhoaSettingsFormValues = z.input<typeof taxhoaSettingsSchema>;
