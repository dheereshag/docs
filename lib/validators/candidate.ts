import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";

function requiredString(message: string, minLength = 1) {
  return z
    .string()
    .transform(collapseWhitespace)
    .refine((val) => val.length >= minLength, { error: message });
}

export const candidateSchema = z.object({
  id: z.number().int().positive().optional(),
  firstName: requiredString("First name is required"),
  middleName: z
    .string()
    .optional()
    .transform((val) => collapseWhitespace(val ?? "")),
  lastName: requiredString("Last name is required"),
  role: requiredString("Role / scope is required"),
  addressLine1: requiredString("Address line 1 is required"),
  city: requiredString("City is required"),
  state: requiredString("State is required"),
  pinCode: requiredString("PIN code must be at least 4 characters", 4),
  taxId: requiredString("Tax ID / PAN must be at least 5 characters", 5),
  monthlyCompensationInr: z
    .number({ error: "Monthly compensation must be a valid number" })
    .positive("Monthly compensation must be positive"),
});

export type CandidateFormValues = z.input<typeof candidateSchema>;
export type CandidateParsedValues = z.output<typeof candidateSchema>;
