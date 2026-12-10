import * as z from "zod";

export const invoiceSettingsSchema = z
  .object({
    id: z.number().int().positive(),
    candidateId: z.coerce.number().int().positive("Candidate is required"),
    buyerCompany: z.string().trim().min(1, "Buyer company is required"),
    buyerAddress: z.string().trim().min(1, "Buyer address is required"),
    buyerTaxId: z.string().trim().min(1, "Buyer tax ID is required"),
    slipCount: z.coerce.number().int().min(1).max(24),
    lastMonthYear: z.coerce.number().int().min(2000).max(2100),
    lastMonthMonth: z.coerce.number().int().min(1).max(12),
    lastMonthDay: z.coerce.number().int().min(1).max(31),
    prefix: z.string().trim().min(1),
    baseInvoiceNumber: z.coerce.number().int().positive(),
    minStep: z.coerce.number().int().min(1),
    maxStep: z.coerce.number().int().min(1),
    fallbackExchangeRate: z.coerce.number().positive(),
    companyName: z.string().trim().min(1),
    companyAddress: z.string().trim().min(1),
    pdfTitle: z.string().trim().min(1),
    pdfAuthor: z.string().trim().min(1),
    pdfCreator: z.string().trim().min(1),
    pdfProducer: z.string().trim().min(1),
    pdfSubject: z.string().trim().min(1),
  })
  .refine((data) => data.minStep <= data.maxStep, {
    message: "Minimum invoice step cannot exceed maximum invoice step",
    path: ["minStep"],
  });

export const invoiceSlipUpdateSchema = z.object({
  id: z.number().int().positive(),
  invoiceNo: z.string().trim().min(1),
  monthLabel: z.string().trim().min(1),
  buyer: z.string().trim().min(1),
  issueDate: z.string().trim().min(1),
  dueDate: z.string().trim().min(1),
  paymentDate: z.string().trim().min(1),
  dueDateIso: z.string().trim().min(1),
  exchangeRate: z.coerce.number().positive(),
});
