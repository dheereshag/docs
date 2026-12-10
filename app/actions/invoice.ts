"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import { invoiceSettings, invoices } from "@/db/invoice/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import { fetchHistoricalExchangeRate, generateInvoiceSlipsDraft } from "@/lib/invoice/format";
import { invoiceSettingsSchema, invoiceSlipUpdateSchema } from "@/lib/validators/invoice";

export type InvoiceActionResult =
  | { ok: true; updatedCount?: number }
  | { ok: false; error: string };

export async function updateInvoiceSettingsAction(
  input: unknown,
  regenerateSlips = false,
): Promise<InvoiceActionResult> {
  const parsed = parseSchemaInput(invoiceSettingsSchema, input, "Invalid invoice settings.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;

  try {
    const updated = db.transaction((tx) => {
      const info = tx.update(invoiceSettings).set(fields).where(eq(invoiceSettings.id, id)).run();
      if (info.changes === 0) {
        return false;
      }

      if (regenerateSlips) {
        const drafts = generateInvoiceSlipsDraft({
          count: parsed.data.slipCount,
          endYear: parsed.data.lastMonthYear,
          endMonth: parsed.data.lastMonthMonth,
          dueDay: parsed.data.lastMonthDay,
          prefix: parsed.data.prefix,
          baseInvoiceNumber: parsed.data.baseInvoiceNumber,
          minStep: parsed.data.minStep,
          maxStep: parsed.data.maxStep,
          buyer: parsed.data.buyerCompany,
          fallbackExchangeRate: parsed.data.fallbackExchangeRate,
          seed: "docs-ssot",
        });

        tx.delete(invoices).where(eq(invoices.settingsId, id)).run();
        if (drafts.length > 0) {
          tx.insert(invoices)
            .values(drafts.map((d) => ({ settingsId: id, ...d })))
            .run();
        }
      } else {
        tx.update(invoices)
          .set({ buyer: parsed.data.buyerCompany })
          .where(eq(invoices.settingsId, id))
          .run();
      }
      return true;
    });

    if (!updated) {
      return { ok: false, error: "Invoice settings record not found." };
    }
  } catch (err) {
    if (isSqliteForeignKeyError(err)) {
      return { ok: false, error: "Selected candidate does not exist." };
    }
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to save invoice settings.",
    };
  }

  revalidatePath("/invoices");
  revalidatePath("/");
  return { ok: true };
}

export async function syncInvoiceFxRatesAction(): Promise<InvoiceActionResult> {
  const db = getStudioDb();
  const [settings] = db.select().from(invoiceSettings).limit(1).all();
  if (!settings) {
    return { ok: false, error: "Invoice settings missing." };
  }

  const rows = db.select().from(invoices).where(eq(invoices.settingsId, settings.id)).all();
  const fallback = settings.fallbackExchangeRate;

  const updates = await Promise.all(
    rows.map(async (row) => ({
      id: row.id,
      rate: await fetchHistoricalExchangeRate(row.dueDateIso, row.exchangeRate || fallback),
    })),
  );

  db.transaction((tx) => {
    for (const item of updates) {
      tx.update(invoices).set({ exchangeRate: item.rate }).where(eq(invoices.id, item.id)).run();
    }
  });

  revalidatePath("/invoices");
  return { ok: true, updatedCount: updates.length };
}

export async function updateInvoiceSlipAction(input: unknown): Promise<InvoiceActionResult> {
  const parsed = parseSchemaInput(invoiceSlipUpdateSchema, input, "Invalid invoice slip update.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;
  const info = db.update(invoices).set(fields).where(eq(invoices.id, id)).run();
  if (info.changes === 0) {
    return { ok: false, error: "Invoice slip not found." };
  }
  revalidatePath("/invoices");
  return { ok: true };
}
