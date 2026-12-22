"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import { attentiveSettings } from "@/db/attentive/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import { attentiveSettingsSchema } from "@/lib/validators/attentive";

export type AttentiveActionResult = { ok: true } | { ok: false; error: string };

export async function updateAttentiveSettingsAction(
  input: unknown,
): Promise<AttentiveActionResult> {
  const parsed = parseSchemaInput(attentiveSettingsSchema, input, "Invalid Attentive settings.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;

  try {
    const info = db.update(attentiveSettings).set(fields).where(eq(attentiveSettings.id, id)).run();
    if (info.changes === 0) {
      return { ok: false, error: "Attentive settings record not found." };
    }
  } catch (err) {
    if (isSqliteForeignKeyError(err)) {
      return { ok: false, error: "Selected candidate does not exist." };
    }
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to save Attentive settings.",
    };
  }

  revalidatePath("/attentive");
  revalidatePath("/attentive/preview");
  revalidatePath("/");
  return { ok: true };
}
