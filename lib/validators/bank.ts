import * as z from "zod";
import { collapseMultilineWhitespace, collapseWhitespace } from "@/lib/candidates/format";

function requiredString(message: string, minLength = 1) {
  return z
    .string()
    .transform(collapseWhitespace)
    .refine((val) => val.length >= minLength, { error: message });
}

export const bankSchema = z.object({
  id: z.number().int().positive().optional(),
  candidateId: z.number({ error: "Candidate is required" }).int().positive("Candidate is required"),
  slug: z
    .string()
    .transform((val) => collapseWhitespace(val).toLowerCase())
    .refine((val) => val.length >= 2, { error: "Slug must be at least 2 characters" })
    .refine((val) => /^[a-z0-9-]+$/.test(val), {
      error: "Slug must contain lowercase letters, numbers, or hyphens",
    }),
  displayName: requiredString("Bank display name is required"),
  footerLabel: requiredString("Footer label is required"),
  accountType: requiredString("Account type is required"),
  accountNumber: requiredString("Account number is required"),
  branch: requiredString("Branch is required"),
  ifsc: requiredString("IFSC must be at least 4 characters", 4),
  currency: requiredString("Currency must be 3-5 characters", 3).refine((val) => val.length <= 5, {
    error: "Currency must be 3-5 characters",
  }),
  openingBalance: z.number({ error: "Opening balance must be a valid number" }),
  page1ItemCount: z
    .number({ error: "Page 1 rows is required" })
    .int("Page 1 rows must be a whole number")
    .min(1, "At least 1 row")
    .max(30, "At most 30 rows"),
  expectedTxnCount: z.number().int().min(0),
  password: z.string().transform(collapseWhitespace),
  logoPath: z.string().transform(collapseWhitespace).nullable().optional(),
  watermarkPath: z.string().transform(collapseWhitespace).nullable().optional(),
  pdfCreator: requiredString("PDF creator is required"),
  pdfProducer: requiredString("PDF producer is required"),
});

export const bankCreateSchema = z.object({
  candidateId: z.number({ error: "Candidate is required" }).int().positive("Candidate is required"),
  slug: z
    .string()
    .transform((val) => collapseWhitespace(val).toLowerCase())
    .refine((val) => val.length >= 2, { error: "Slug must be at least 2 characters" })
    .refine((val) => /^[a-z0-9-]+$/.test(val), {
      error: "Slug must contain lowercase letters, numbers, or hyphens",
    }),
  displayName: requiredString("Bank display name is required"),
  accountNumber: requiredString("Account number is required"),
  ifsc: requiredString("IFSC must be at least 4 characters", 4),
  branch: requiredString("Branch is required"),
});

export const bankTransactionSchema = z.object({
  id: z.number().int().positive().optional(),
  bankId: z.number().int().positive(),
  sortOrder: z.number().int().min(0),
  txnDate: requiredString("Transaction date is required"),
  details: z
    .string()
    .transform(collapseMultilineWhitespace)
    .refine((val) => val.length >= 1, { error: "Transaction details are required" }),
  debit: z.number({ error: "Debit must be a valid number" }).min(0, "Debit cannot be negative"),
  credit: z.number({ error: "Credit must be a valid number" }).min(0, "Credit cannot be negative"),
});
