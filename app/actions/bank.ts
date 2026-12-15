"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import { banks } from "@/db/bank/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  isSqliteUniqueError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import { bankSchema } from "@/lib/validators/bank";

export type BankActionResult = { ok: true; slug?: string } | { ok: false; error: string };

export async function upsertBankAction(input: unknown): Promise<BankActionResult> {
  const parsed = parseSchemaInput(bankSchema, input, "Invalid bank details.");
  if (!parsed.ok) return parsed;

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;
  const payload = {
    ...fields,
    logoPath: fields.logoPath || null,
    watermarkPath: fields.watermarkPath || null,
  };

  try {
    if (id) {
      db.update(banks).set(payload).where(eq(banks.id, id)).run();
    } else {
      db.insert(banks).values(payload).run();
    }
  } catch (err) {
    if (isSqliteUniqueError(err)) {
      return { ok: false, error: `A bank with slug "${parsed.data.slug}" already exists.` };
    }
    if (isSqliteForeignKeyError(err)) {
      return { ok: false, error: "Selected candidate does not exist." };
    }
    return { ok: false, error: extractSqliteErrorInfo(err).message || "Failed to save bank." };
  }

  revalidatePath("/banks");
  revalidatePath(`/banks/${parsed.data.slug}`);
  revalidatePath("/");
  return { ok: true, slug: parsed.data.slug };
}

export async function deleteBankAction(bankId: number): Promise<BankActionResult> {
  if (!Number.isInteger(bankId) || bankId <= 0) {
    return { ok: false, error: "Invalid bank id." };
  }
  const db = getStudioDb();
  db.delete(banks).where(eq(banks.id, bankId)).run();
  revalidatePath("/banks");
  revalidatePath("/");
  return { ok: true };
}
