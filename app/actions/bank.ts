"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import {
  getBankBySlug,
  recordBankStatementHistory,
  replaceRandomBankTransactions,
  syncCandidateInvoiceSalariesToBank,
  type SalarySyncResult,
} from "@/db/bank/queries";
import { banks, bankTransactions } from "@/db/bank/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  isSqliteUniqueError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import type { BankDTO, BankStatementHistoryDTO } from "@/lib/types/bank";
import {
  bankSchema,
  bankStatementHistorySchema,
  bankTransactionSchema,
} from "@/lib/validators/bank";

export type BankActionResult = { ok: true; slug?: string } | { ok: false; error: string };
export type BankSyncActionResult = ({ ok: true } & SalarySyncResult) | { ok: false; error: string };
export type PrepareBankExportResult =
  | { ok: true; bank: BankDTO; synced: SalarySyncResult }
  | { ok: false; error: string };
export type RecordStatementHistoryResult =
  | { ok: true; entry: BankStatementHistoryDTO }
  | { ok: false; error: string };
export type RandomTxnsActionResult =
  | { ok: true; removedCount: number; insertedCount: number }
  | { ok: false; error: string };

export async function upsertBankAction(input: unknown): Promise<BankActionResult> {
  const parsed = parseSchemaInput(bankSchema, input, "Invalid bank details.");
  if (!parsed.ok) {
    return parsed;
  }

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
      return {
        ok: false,
        error: `A bank with slug "${parsed.data.slug}" already exists.`,
      };
    }
    if (isSqliteForeignKeyError(err)) {
      return { ok: false, error: "Selected candidate does not exist." };
    }
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to save bank.",
    };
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

export async function upsertBankTransactionAction(
  input: unknown,
  bankSlug: string,
): Promise<BankActionResult> {
  const parsed = parseSchemaInput(bankTransactionSchema, input, "Invalid transaction details.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;

  try {
    if (id) {
      db.update(bankTransactions).set(fields).where(eq(bankTransactions.id, id)).run();
    } else {
      db.insert(bankTransactions).values(fields).run();
    }
  } catch (err) {
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to save transaction.",
    };
  }

  revalidatePath(`/banks/${bankSlug}`);
  revalidatePath("/banks");
  return { ok: true };
}

export async function deleteBankTransactionAction(
  transactionId: number,
  bankSlug: string,
): Promise<BankActionResult> {
  if (!Number.isInteger(transactionId) || transactionId <= 0) {
    return { ok: false, error: "Invalid transaction id." };
  }
  const db = getStudioDb();
  db.delete(bankTransactions).where(eq(bankTransactions.id, transactionId)).run();
  revalidatePath(`/banks/${bankSlug}`);
  revalidatePath("/banks");
  return { ok: true };
}

export async function syncBankSalaryAction(
  bankId: number,
  bankSlug: string,
): Promise<BankSyncActionResult> {
  if (!Number.isInteger(bankId) || bankId <= 0) {
    return { ok: false, error: "Invalid bank id." };
  }
  try {
    const synced = syncCandidateInvoiceSalariesToBank(bankId);
    revalidatePath(`/banks/${bankSlug}`);
    revalidatePath("/banks");
    return { ok: true, ...synced };
  } catch (err) {
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to sync salary transactions.",
    };
  }
}

export async function prepareBankStatementExportAction(
  bankId: number,
  bankSlug: string,
): Promise<PrepareBankExportResult> {
  if (!Number.isInteger(bankId) || bankId <= 0) {
    return { ok: false, error: "Invalid bank id." };
  }
  try {
    const db = getStudioDb();
    const synced = syncCandidateInvoiceSalariesToBank(bankId, db);
    const updatedBank = getBankBySlug(bankSlug, db);
    if (!updatedBank) {
      return { ok: false, error: "Bank profile not found." };
    }
    revalidatePath(`/banks/${bankSlug}`);
    revalidatePath("/banks");
    return { ok: true, bank: updatedBank, synced };
  } catch (err) {
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to prepare statement export.",
    };
  }
}

export async function recordBankStatementHistoryAction(
  input: unknown,
  bankSlug: string,
): Promise<RecordStatementHistoryResult> {
  const parsed = parseSchemaInput(
    bankStatementHistorySchema,
    input,
    "Invalid statement history payload.",
  );
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const [bank] = db
    .select({ id: banks.id, candidateId: banks.candidateId })
    .from(banks)
    .where(eq(banks.id, parsed.data.bankId))
    .limit(1)
    .all();

  if (!bank) {
    return { ok: false, error: "Bank profile not found." };
  }

  try {
    const entry = recordBankStatementHistory(
      {
        ...parsed.data,
        candidateId: bank.candidateId,
      },
      db,
    );
    revalidatePath(`/banks/${bankSlug}`);
    revalidatePath("/banks");
    return { ok: true, entry };
  } catch (err) {
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to record statement history.",
    };
  }
}

export async function generateRandomBankTransactionsAction(
  bankId: number,
  bankSlug: string,
): Promise<RandomTxnsActionResult> {
  if (!Number.isInteger(bankId) || bankId <= 0) {
    return { ok: false, error: "Invalid bank id." };
  }
  try {
    const res = replaceRandomBankTransactions(bankId);
    revalidatePath(`/banks/${bankSlug}`);
    revalidatePath("/banks");
    return { ok: true, ...res };
  } catch (err) {
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to generate random transactions.",
    };
  }
}
