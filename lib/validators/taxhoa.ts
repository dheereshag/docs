import * as z from "zod";

export const taxhoaSettingsSchema = z.object({
  id: z.number().int().positive(),
  candidateId: z.coerce.number().int().positive("Candidate is required"),
  offerDate: z.string().trim().min(1, "Offer date is required"),
  offerDeadline: z.string().trim().min(1, "Offer deadline is required"),
  joiningDate: z.string().trim().min(1, "Joining date is required"),
  relievingDate: z.string().trim().min(1, "Relieving date is required"),
  issueDate: z.string().trim().min(1, "Issue date is required"),
});
