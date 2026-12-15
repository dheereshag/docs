import * as z from "zod";
import { collapseMultilineWhitespace, collapseWhitespace } from "@/lib/candidates/format";

function requiredText(error: string, minLength = 1) {
  return z.string({ error }).overwrite(collapseWhitespace).min(minLength, { error });
}

const slugSchema = z
  .string({ error: "Slug is required" })
  .overwrite((val) => collapseWhitespace(val).toLowerCase())
  .min(2, { error: "Slug must be at least 2 characters" })
  .regex(/^[a-z0-9-]+$/, { error: "Slug must contain lowercase letters, numbers, or hyphens" });

export const bankSchema = z.object({
  id: z.int({ error: "Invalid bank id" }).positive().optional(),
  candidateId: z
    .int({ error: "Candidate is required" })
    .positive({ error: "Candidate is required" }),
  slug: slugSchema,
  displayName: requiredText("Bank display name is required"),
  footerLabel: requiredText("Footer label is required"),
  accountType: requiredText("Account type is required"),
  accountNumber: requiredText("Account number is required"),
  customerId: z.string().overwrite(collapseWhitespace).default(""),
  communicationAddress: z.string().overwrite(collapseMultilineWhitespace).default(""),
  emailMasked: z.string().overwrite(collapseWhitespace).default(""),
  phoneMasked: z.string().overwrite(collapseWhitespace).default(""),
  ckycMasked: z.string().overwrite(collapseWhitespace).default(""),
  nomination: z.string().overwrite(collapseWhitespace).default("Not Registered"),
  branch: requiredText("Branch is required"),
  branchAddress: z.string().overwrite(collapseMultilineWhitespace).default(""),
  ifsc: requiredText("IFSC must be at least 4 characters", 4),
  micr: z.string().overwrite(collapseWhitespace).default(""),
  accountOpeningDate: z.string().overwrite(collapseWhitespace).default(""),
  accountStatus: z.string().overwrite(collapseWhitespace).default("ACTIVE"),
  currency: requiredText("Currency must be 3-5 characters", 3).max(5, {
    error: "Currency must be 3-5 characters",
  }),
  openingBalance: z.number({ error: "Opening balance must be a valid number" }),
  page1ItemCount: z
    .int({ error: "Page 1 rows must be a whole number" })
    .min(1, { error: "At least 1 row" })
    .max(30, { error: "At most 30 rows" }),
  expectedTxnCount: z.int().min(0),
  password: z.string().overwrite(collapseWhitespace),
  logoPath: z.string().overwrite(collapseWhitespace).nullable().optional(),
  watermarkPath: z.string().overwrite(collapseWhitespace).nullable().optional(),
  pdfCreator: requiredText("PDF creator is required"),
  pdfProducer: requiredText("PDF producer is required"),
});

export const bankCreateSchema = z.object({
  candidateId: z
    .int({ error: "Candidate is required" })
    .positive({ error: "Candidate is required" }),
  slug: slugSchema,
  displayName: requiredText("Bank display name is required"),
  accountNumber: requiredText("Account number is required"),
  ifsc: requiredText("IFSC must be at least 4 characters", 4),
  branch: requiredText("Branch is required"),
});

export const bankTransactionSchema = z.object({
  id: z.int({ error: "Invalid transaction id" }).positive().optional(),
  bankId: z.int().positive(),
  sortOrder: z.int().min(0),
  txnDate: requiredText("Transaction date is required"),
  details: z
    .string({ error: "Transaction details are required" })
    .overwrite(collapseMultilineWhitespace)
    .min(1, { error: "Transaction details are required" }),
  debit: z
    .number({ error: "Debit must be a valid number" })
    .min(0, { error: "Debit cannot be negative" }),
  credit: z
    .number({ error: "Credit must be a valid number" })
    .min(0, { error: "Credit cannot be negative" }),
});

export const bankStatementHistorySchema = z.object({
  bankId: z.int().positive(),
  fileName: requiredText("File name is required"),
  openingBalance: z.number({ error: "Opening balance must be a valid number" }),
  totalCredits: z.number().min(0),
  totalDebits: z.number().min(0),
  endingBalance: z.number({ error: "Ending balance must be a valid number" }),
  transactionCount: z.int().min(0),
  generatedAt: requiredText("Generated timestamp is required"),
});
