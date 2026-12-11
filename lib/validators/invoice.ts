import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";

function requiredString(message: string, minLength = 1) {
  return z
    .string()
    .transform(collapseWhitespace)
    .refine((val) => val.length >= minLength, { error: message });
}

export const invoiceSellerSchema = z.object({
  id: z.number().int().positive(),
  candidateId: z.number({ error: "Candidate is required" }).int().positive("Candidate is required"),
});

export const invoiceSettingsSchema = z
  .object({
    id: z.number().int().positive(),
    candidateId: z
      .number({ error: "Candidate is required" })
      .int()
      .positive("Candidate is required"),
    slipCount: z
      .number({ error: "Slip count is required" })
      .int("Slip count must be a whole number")
      .min(1, "Minimum 1 slip")
      .max(24, "Maximum 24 slips"),
    lastMonthYear: z
      .number({ error: "Anchor year is required" })
      .int("Year must be a whole number")
      .min(2000, "Year must be 2000 or later")
      .max(2100, "Year must be 2100 or earlier"),
    lastMonthMonth: z
      .number({ error: "Anchor month is required" })
      .int("Month must be a whole number")
      .min(1, "Month must be 1-12")
      .max(12, "Month must be 1-12"),
    lastMonthDay: z
      .number({ error: "Due day is required" })
      .int("Day must be a whole number")
      .min(1, "Day must be 1-31")
      .max(31, "Day must be 1-31"),
    prefix: requiredString("Invoice prefix is required"),
    baseInvoiceNumber: z
      .number({ error: "Base invoice number is required" })
      .int("Base invoice number must be a whole number")
      .positive("Base invoice number must be positive"),
    minStep: z
      .number({ error: "Min step is required" })
      .int("Min step must be a whole number")
      .min(1, "Min step must be at least 1"),
    maxStep: z
      .number({ error: "Max step is required" })
      .int("Max step must be a whole number")
      .min(1, "Max step must be at least 1"),
  })
  .refine((data) => data.minStep <= data.maxStep, {
    error: "Minimum invoice step cannot exceed maximum invoice step",
    path: ["minStep"],
  });

export const invoiceSlipFxSchema = z.object({
  exchangeRate: z
    .number({ error: "Exchange rate must be a valid number" })
    .positive("Exchange rate must be positive"),
});

export const invoiceSlipUpdateSchema = z.object({
  id: z.number().int().positive(),
  invoiceNo: requiredString("Invoice number is required"),
  monthLabel: requiredString("Month label is required"),
  buyer: requiredString("Buyer is required"),
  issueDate: requiredString("Issue date is required"),
  dueDate: requiredString("Due date is required"),
  paymentDate: requiredString("Payment date is required"),
  dueDateIso: requiredString("Due date ISO is required"),
  exchangeRate: z
    .number({ error: "Exchange rate must be a valid number" })
    .positive("Exchange rate must be positive"),
});
