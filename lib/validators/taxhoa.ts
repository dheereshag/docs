import * as z from "zod";

export const taxhoaSettingsSchema = z.object({
  id: z.number().int().positive(),
  candidateId: z.coerce.number().int().positive("Candidate is required"),
  company: z.string().trim().min(1, "Company name is required"),
  companyShort: z.string().trim().min(1, "Short company name is required"),
  founderName: z.string().trim().min(1, "Founder name is required"),
  founderTitle: z.string().trim().min(1, "Founder title is required"),
  offerDate: z.string().trim().min(1, "Offer date is required"),
  offerDeadline: z.string().trim().min(1, "Offer deadline is required"),
  joiningDate: z.string().trim().min(1, "Joining date is required"),
  relievingDate: z.string().trim().min(1, "Relieving date is required"),
  issueDate: z.string().trim().min(1, "Issue date is required"),
  brandTagline: z.string().trim().min(1, "Brand tagline is required"),
  orgAddress: z.string().trim().min(1, "Organization address is required"),
  supportEmail: z.email("Invalid support email address"),
  workingHours: z.string().trim().min(1, "Working hours are required"),
  benefits: z.array(z.string().trim().min(1)).min(1, "At least one benefit is required"),
  employmentTerms: z.string().trim().min(1, "Employment terms are required"),
  pdfAuthor: z.string().trim().min(1),
  pdfCreator: z.string().trim().min(1),
  pdfProducer: z.string().trim().min(1),
});
