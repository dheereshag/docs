"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as z from "zod";
import { getStudioDb } from "@/db";
import { getTaxhoaData } from "@/db/taxhoa/queries";
import { taxhoaHikes, taxhoaSettings } from "@/db/taxhoa/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  isSqliteUniqueError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import {
  isOnOrBeforeTaxhoaDate,
  isStrictlyLaterTaxhoaDate,
  parseTaxhoaDate,
} from "@/lib/taxhoa/format";
import type { TaxhoaHikeDTO } from "@/lib/types/taxhoa";
import {
  taxhoaHikeSchema,
  taxhoaSettingsSchema,
  validateTaxhoaHikeAgainstSettings,
} from "@/lib/validators/taxhoa";

export type TaxhoaActionResult = { ok: true } | { ok: false; error: string };
export type TaxhoaHikeActionResult =
  | { ok: true; hike: TaxhoaHikeDTO }
  | { ok: false; error: string };

const positiveIdSchema = z.int().positive();

export async function updateTaxhoaSettingsAction(input: unknown): Promise<TaxhoaActionResult> {
  const parsed = parseSchemaInput(taxhoaSettingsSchema, input, "Invalid TaxHoa settings.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;

  const existingHikes = db
    .select({
      id: taxhoaHikes.id,
      effectiveDate: taxhoaHikes.effectiveDate,
    })
    .from(taxhoaHikes)
    .where(eq(taxhoaHikes.settingsId, id))
    .all();

  for (const hike of existingHikes) {
    if (!isStrictlyLaterTaxhoaDate(hike.effectiveDate, fields.joiningDate)) {
      return {
        ok: false,
        error: `Cannot save dates: hike effective on ${hike.effectiveDate} must remain after joining date (${fields.joiningDate}).`,
      };
    }
    if (
      fields.relievingDate !== null &&
      !isOnOrBeforeTaxhoaDate(hike.effectiveDate, fields.relievingDate)
    ) {
      return {
        ok: false,
        error: `Cannot save dates: hike effective on ${hike.effectiveDate} must remain on or before relieving date (${fields.relievingDate}).`,
      };
    }
  }

  try {
    const info = db.update(taxhoaSettings).set(fields).where(eq(taxhoaSettings.id, id)).run();
    if (info.changes === 0) {
      return { ok: false, error: "TaxHoa settings record not found." };
    }
  } catch (err) {
    if (isSqliteForeignKeyError(err)) {
      return { ok: false, error: "Selected candidate does not exist." };
    }
    return { ok: false, error: extractSqliteErrorInfo(err).message || "Failed to save settings." };
  }

  revalidatePath("/taxhoa");
  revalidatePath("/");
  return { ok: true };
}

export async function upsertTaxhoaHikeAction(input: unknown): Promise<TaxhoaHikeActionResult> {
  const parsed = parseSchemaInput(taxhoaHikeSchema, input, "Invalid hike letter details.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const hikeInput = parsed.data;
  const settings = db.query.taxhoaSettings
    .findFirst({
      where: { id: hikeInput.settingsId },
      with: {
        candidate: true,
        hikes: { orderBy: { effectiveDateIso: "asc", id: "asc" } },
      },
    })
    .sync();

  if (!settings?.candidate) {
    return { ok: false, error: "TaxHoa settings record not found." };
  }

  const check = validateTaxhoaHikeAgainstSettings({
    hike: hikeInput,
    settings: {
      joiningDate: settings.joiningDate,
      relievingDate: settings.relievingDate ?? null,
      offerCompensationInr: settings.offerCompensationInr,
      isUnpaidIntern: settings.isUnpaidIntern,
      candidateRole: settings.candidate.role,
    },
    existingHikes: settings.hikes,
  });

  if (!check.ok) {
    return check;
  }

  const parsedLetterDate = parseTaxhoaDate(hikeInput.letterDate) ?? new Date();
  const metadataDateIso = new Date(
    parsedLetterDate.getFullYear(),
    parsedLetterDate.getMonth(),
    parsedLetterDate.getDate(),
    11,
    0,
    0,
  ).toISOString();

  const rowValues = {
    settingsId: hikeInput.settingsId,
    letterDate: hikeInput.letterDate,
    effectiveDate: hikeInput.effectiveDate,
    effectiveDateIso: check.effectiveDateIso,
    previousCompensationInr: hikeInput.previousCompensationInr,
    revisedCompensationInr: hikeInput.revisedCompensationInr,
    newRole: hikeInput.newRole,
    note: hikeInput.note,
    metadataDateIso,
  };

  let savedId: number;
  try {
    if (hikeInput.id !== undefined) {
      const updated = db
        .update(taxhoaHikes)
        .set(rowValues)
        .where(
          and(eq(taxhoaHikes.id, hikeInput.id), eq(taxhoaHikes.settingsId, hikeInput.settingsId)),
        )
        .returning({ id: taxhoaHikes.id })
        .all();
      if (updated.length === 0) {
        return { ok: false, error: "Hike letter not found." };
      }
      savedId = updated[0].id;
    } else {
      const inserted = db
        .insert(taxhoaHikes)
        .values(rowValues)
        .returning({ id: taxhoaHikes.id })
        .all();
      savedId = inserted[0].id;
    }
  } catch (err) {
    if (isSqliteUniqueError(err)) {
      return { ok: false, error: "A hike letter already exists for this effective date." };
    }
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to save hike letter.",
    };
  }

  const resolved = getTaxhoaData(db).hikes.find((h) => h.id === savedId);
  if (!resolved) {
    return { ok: false, error: "Failed to reload saved hike letter." };
  }

  revalidatePath("/taxhoa");
  return { ok: true, hike: resolved };
}

export async function deleteTaxhoaHikeAction(id: unknown): Promise<TaxhoaActionResult> {
  const parsed = parseSchemaInput(positiveIdSchema, id, "Invalid hike letter ID.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  try {
    const info = db.delete(taxhoaHikes).where(eq(taxhoaHikes.id, parsed.data)).run();
    if (info.changes === 0) {
      return { ok: false, error: "Hike letter not found." };
    }
  } catch (err) {
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to delete hike letter.",
    };
  }

  revalidatePath("/taxhoa");
  return { ok: true };
}
