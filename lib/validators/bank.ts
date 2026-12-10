import * as z from "zod";

export const bankSchema = z.object({
  id: z.number().int().positive().optional(),
  candidateId: z.coerce.number().int().positive("Candidate is required"),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, or hyphens"),
  displayName: z.string().trim().min(1, "Bank display name is required"),
  footerLabel: z.string().trim().min(1, "Footer label is required"),
  accountType: z.string().trim().min(1),
  accountNumber: z.string().trim().min(1),
  branch: z.string().trim().min(1),
  ifsc: z.string().trim().min(4),
  currency: z.string().trim().min(3).max(5),
  openingBalance: z.coerce.number(),
  page1ItemCount: z.coerce.number().int().min(1).max(30),
  expectedTxnCount: z.coerce.number().int().min(0),
  password: z.string().trim(),
  logoPath: z.string().trim().nullable().optional(),
  watermarkPath: z.string().trim().nullable().optional(),
  pdfCreator: z.string().trim().min(1),
  pdfProducer: z.string().trim().min(1),
});

export const bankTransactionSchema = z.object({
  id: z.number().int().positive().optional(),
  bankId: z.number().int().positive(),
  sortOrder: z.coerce.number().int().min(0),
  txnDate: z.string().trim().min(1, "Transaction date is required"),
  details: z.string().trim().min(1, "Transaction details are required"),
  debit: z.coerce.number().min(0),
  credit: z.coerce.number().min(0),
});
