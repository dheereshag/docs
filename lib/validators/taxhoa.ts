import * as z from "zod";
import { collapseWhitespace } from "@/lib/candidates/format";
import {
  isOnOrBeforeTaxhoaDate,
  isStrictlyLaterTaxhoaDate,
  parseTaxhoaDate,
  toTaxhoaDateIso,
} from "@/lib/taxhoa/format";
import { resolveHikeBaselineForDate, type RawTaxhoaHike } from "@/lib/taxhoa/hikes";

function requiredTaxhoaDate(label: string) {
  return z
    .string({ error: `${label} is required` })
    .overwrite(collapseWhitespace)
    .min(1, { error: `${label} is required` })
    .refine((val) => parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

function optionalTaxhoaDate(label: string) {
  return z
    .union([z.string(), z.null()])
    .overwrite((val) => {
      if (val === null) return null;
      const cleaned = collapseWhitespace(val);
      return cleaned.length === 0 ? null : cleaned;
    })
    .refine((val) => val === null || parseTaxhoaDate(val) !== undefined, {
      error: `${label} must be a valid date`,
    });
}

export const taxhoaSettingsSchema = z
  .object({
    id: z.int().positive(),
    candidateId: z
      .int({ error: "Candidate is required" })
      .positive({ error: "Candidate is required" }),
    isUnpaidIntern: z.boolean(),
    offerReleaseDate: requiredTaxhoaDate("Offer release date"),
    offerCompensationInr: z
      .number({ error: "Offer salary must be a number" })
      .int({ error: "Offer salary must be a whole number in INR" })
      .min(0, { error: "Offer salary cannot be negative" })
      .max(100000000, { error: "Offer salary exceeds limit" }),
    joiningDate: requiredTaxhoaDate("Joining date"),
    relievingDate: optionalTaxhoaDate("Relieving date"),
    issueDate: optionalTaxhoaDate("Letter issue date"),
  })
  .check((ctx) => {
    const val = ctx.value;
    if (!val.isUnpaidIntern && val.offerCompensationInr < 1000) {
      ctx.issues.push({
        code: "custom",
        input: val.offerCompensationInr,
        path: ["offerCompensationInr"],
        message: "Offer salary must be at least INR 1,000",
      });
    }

    const offerParsed = parseTaxhoaDate(val.offerReleaseDate);
    const joiningParsed = parseTaxhoaDate(val.joiningDate);
    if (
      offerParsed &&
      joiningParsed &&
      !isStrictlyLaterTaxhoaDate(val.joiningDate, val.offerReleaseDate)
    ) {
      ctx.issues.push({
        code: "custom",
        input: val.joiningDate,
        path: ["joiningDate"],
        message: "Joining date must be strictly later than offer release date",
      });
    }

    if (val.relievingDate !== null) {
      const relievingParsed = parseTaxhoaDate(val.relievingDate);
      if (
        joiningParsed &&
        relievingParsed &&
        !isStrictlyLaterTaxhoaDate(val.relievingDate, val.joiningDate)
      ) {
        ctx.issues.push({
          code: "custom",
          input: val.relievingDate,
          path: ["relievingDate"],
          message: "Relieving date must be strictly later than joining date",
        });
      }

      if (val.issueDate === null) {
        ctx.issues.push({
          code: "custom",
          input: val.issueDate,
          path: ["issueDate"],
          message: "Letter issue date is required when relieving date is set",
        });
      } else {
        const issueParsed = parseTaxhoaDate(val.issueDate);
        if (
          relievingParsed &&
          issueParsed &&
          !isStrictlyLaterTaxhoaDate(val.issueDate, val.relievingDate)
        ) {
          ctx.issues.push({
            code: "custom",
            input: val.issueDate,
            path: ["issueDate"],
            message: "Letter issue date must be strictly later than relieving date",
          });
        }
      }
    } else if (val.issueDate !== null) {
      ctx.issues.push({
        code: "custom",
        input: val.issueDate,
        path: ["issueDate"],
        message: "Relieving date is required when letter issue date is set",
      });
    }
  });

export type TaxhoaSettingsFormValues = z.input<typeof taxhoaSettingsSchema>;

function optionalTrimmedText(label: string, maxLength: number) {
  return z
    .union([z.string(), z.null()])
    .optional()
    .transform((val): string | null => {
      if (val === null || val === undefined) return null;
      const cleaned = collapseWhitespace(val);
      return cleaned.length === 0 ? null : cleaned;
    })
    .refine((val) => val === null || val.length <= maxLength, {
      error: `${label} must be ${maxLength} characters or fewer`,
    });
}

function optionalNullableCompensation(label: string) {
  return z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((val, ctx): number | null => {
      if (val === null || val === undefined) return null;
      if (typeof val === "string") {
        const cleaned = val.trim();
        if (cleaned.length === 0) return null;
        const parsed = Number(cleaned);
        if (!Number.isFinite(parsed)) {
          ctx.addIssue({
            code: "custom",
            message: `${label} must be a valid number`,
          });
          return z.NEVER;
        }
        return parsed;
      }
      if (!Number.isFinite(val)) {
        return null;
      }
      return val;
    })
    .refine((val) => val === null || Number.isInteger(val), {
      error: `${label} must be a whole number in INR`,
    })
    .refine((val) => val === null || val >= 0, {
      error: `${label} cannot be negative`,
    })
    .refine((val) => val === null || val <= 100000000, {
      error: `${label} exceeds limit`,
    });
}

export const taxhoaHikeSchema = z.object({
  id: z.int().positive().optional(),
  settingsId: z
    .int({ error: "TaxHoa settings reference is required" })
    .positive({ error: "TaxHoa settings reference is required" }),
  letterDate: requiredTaxhoaDate("Letter date"),
  effectiveDate: requiredTaxhoaDate("Effective date"),
  previousCompensationInr: optionalNullableCompensation("Previous salary override"),
  revisedCompensationInr: z
    .number({ error: "Revised salary must be a number" })
    .int({ error: "Revised salary must be a whole number in INR" })
    .min(1000, { error: "Revised salary must be at least INR 1,000" })
    .max(100000000, { error: "Revised salary exceeds limit" }),
  newRole: optionalTrimmedText("New role / designation", 100),
  note: optionalTrimmedText("Note / reason", 400),
});

export type TaxhoaHikeFormValues = z.input<typeof taxhoaHikeSchema>;
export type TaxhoaHikeParsedValues = z.output<typeof taxhoaHikeSchema>;

export function validateTaxhoaHikeAgainstSettings(params: {
  hike: TaxhoaHikeParsedValues;
  settings: {
    joiningDate: string;
    relievingDate: string | null;
    offerCompensationInr: number;
    isUnpaidIntern: boolean;
    candidateRole: string;
  };
  existingHikes: Array<
    Pick<
      RawTaxhoaHike,
      "id" | "effectiveDate" | "effectiveDateIso" | "revisedCompensationInr" | "newRole"
    >
  >;
}): { ok: true; effectiveDateIso: string } | { ok: false; error: string } {
  const { hike, settings, existingHikes } = params;
  const effectiveDateIso = toTaxhoaDateIso(hike.effectiveDate);
  if (!effectiveDateIso) {
    return { ok: false, error: "Effective date must be a valid date." };
  }

  if (!isStrictlyLaterTaxhoaDate(hike.effectiveDate, settings.joiningDate)) {
    return {
      ok: false,
      error: `Effective date must be strictly later than joining date (${settings.joiningDate}).`,
    };
  }

  if (
    settings.relievingDate !== null &&
    !isOnOrBeforeTaxhoaDate(hike.effectiveDate, settings.relievingDate)
  ) {
    return {
      ok: false,
      error: `Effective date must be on or before relieving date (${settings.relievingDate}).`,
    };
  }

  const baseline = resolveHikeBaselineForDate({
    effectiveDateIso,
    excludeHikeId: hike.id,
    existingHikes,
    context: {
      offerCompensationInr: settings.offerCompensationInr,
      isUnpaidIntern: settings.isUnpaidIntern,
      candidateRole: settings.candidateRole,
    },
  });

  const resolvedPrevious =
    hike.previousCompensationInr !== null
      ? hike.previousCompensationInr
      : baseline.autoPreviousCompensationInr;

  if (hike.revisedCompensationInr < resolvedPrevious) {
    return {
      ok: false,
      error: `Revised salary cannot be lower than previous salary (INR ${resolvedPrevious.toLocaleString("en-IN")}).`,
    };
  }

  if (hike.revisedCompensationInr === resolvedPrevious && !hike.newRole && !hike.note) {
    return {
      ok: false,
      error: "Revised salary must exceed previous salary unless a new role or note is provided.",
    };
  }

  return { ok: true, effectiveDateIso };
}
