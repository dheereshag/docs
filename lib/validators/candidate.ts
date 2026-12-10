import * as z from "zod";

export const candidateSchema = z.object({
  id: z.number().int().positive().optional(),
  fullName: z.string().trim().min(1, "Full name is required"),
  firstName: z.string().trim().min(1, "First name is required"),
  role: z.string().trim().min(1, "Role / scope is required"),
  addressLine1: z.string().trim().min(1, "Address line 1 is required"),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1, "State is required"),
  pinCode: z.string().trim().min(4, "PIN code is required"),
  taxId: z.string().trim().min(5, "Tax ID / PAN is required"),
  monthlyCompensationInr: z.coerce.number().positive("Monthly compensation must be positive"),
});
