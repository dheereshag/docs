import * as z from "zod";

export const invoiceSellerSchema = z.object({
  id: z.int().positive(),
  candidateId: z
    .int({ error: "Candidate is required" })
    .positive({ error: "Candidate is required" }),
});

export const invoiceSettingsSchema = z.object({
  id: z.int().positive(),
  candidateId: z
    .int({ error: "Candidate is required" })
    .positive({ error: "Candidate is required" }),
  slipCount: z
    .int({ error: "Slip count must be a whole number" })
    .min(1, { error: "Minimum 1 slip" })
    .max(24, { error: "Maximum 24 slips" }),
  lastMonthYear: z
    .int({ error: "Anchor year must be a whole number" })
    .min(2000, { error: "Year must be 2000 or later" })
    .max(2100, { error: "Year must be 2100 or earlier" }),
  lastMonthMonth: z
    .int({ error: "Anchor month must be a whole number" })
    .min(1, { error: "Month must be 1-12" })
    .max(12, { error: "Month must be 1-12" }),
  lastMonthDay: z
    .int({ error: "Due day must be a whole number" })
    .min(1, { error: "Day must be 1-31" })
    .max(31, { error: "Day must be 1-31" }),
});
