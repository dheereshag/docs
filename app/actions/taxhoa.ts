"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import { taxhoaSettings } from "@/db/taxhoa/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import { taxhoaSettingsSchema } from "@/lib/validators/taxhoa";

export type TaxhoaActionResult = { ok: true } | { ok: false; error: string };

export async function updateTaxhoaSettingsAction(input: unknown): Promise<TaxhoaActionResult> {
  const parsed = parseSchemaInput(taxhoaSettingsSchema, input, "Invalid TaxHoa settings.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, benefits, ...fields } = parsed.data;

  try {
    const info = db
      .update(taxhoaSettings)
      .set({
        ...fields,
        benefitsJson: JSON.stringify(benefits),
      })
      .where(eq(taxhoaSettings.id, id))
      .run();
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
