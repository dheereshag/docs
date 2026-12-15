import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";

function requiredText(error: string, minLength = 1) {
  return z.string({ error }).overwrite(collapseWhitespace).min(minLength, { error });
}

export const candidateSchema = z.object({
  id: z.int({ error: "Invalid candidate id" }).positive().optional(),
  firstName: requiredText("First name is required"),
  middleName: z
    .string()
    .overwrite(collapseWhitespace)
    .optional()
    .transform((val) => val ?? ""),
  lastName: requiredText("Last name is required"),
  role: requiredText("Role / scope is required"),
  addressLine1: requiredText("Address line 1 is required"),
  addressLine2: z
    .string()
    .overwrite(collapseWhitespace)
    .optional()
    .transform((val) => val ?? ""),
  city: requiredText("City is required"),
  state: requiredText("State is required"),
  pinCode: requiredText("PIN code must be at least 4 characters", 4),
  taxId: requiredText("Tax ID / PAN must be at least 5 characters", 5),
  monthlyCompensationInr: z
    .number({ error: "Monthly compensation must be a valid number" })
    .positive({ error: "Monthly compensation must be positive" }),
});

export type CandidateFormValues = z.input<typeof candidateSchema>;
export type CandidateParsedValues = z.output<typeof candidateSchema>;
