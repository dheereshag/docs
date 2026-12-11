import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";

function requiredText(error: string, minLength = 1) {
  return z.string({ error }).overwrite(collapseWhitespace).min(minLength, { error });
}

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

export const invoiceSlipFxSchema = z.object({
  exchangeRate: z
    .number({ error: "Exchange rate must be a valid number" })
    .positive({ error: "Exchange rate must be positive" }),
});

export const invoiceSlipUpdateSchema = z.object({
  id: z.int().positive(),
  invoiceNo: requiredText("Invoice number is required"),
  monthLabel: requiredText("Month label is required"),
  buyer: requiredText("Buyer is required"),
  issueDate: requiredText("Issue date is required"),
  dueDate: requiredText("Due date is required"),
  paymentDate: requiredText("Payment date is required"),
  dueDateIso: z.iso.date({ error: "Due date ISO must be YYYY-MM-DD" }),
  exchangeRate: z
    .number({ error: "Exchange rate must be a valid number" })
    .positive({ error: "Exchange rate must be positive" }),
});
