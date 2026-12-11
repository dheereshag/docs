"use server";

import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import { invoiceSettings, invoices } from "@/db/invoice/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import {
  computeNextBaseInvoiceNumber,
  fetchHistoricalExchangeRate,
  generateInvoiceSlipsDraft,
} from "@/lib/invoice/format";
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

  let drafts: ReturnType<typeof generateInvoiceSlipsDraft> | null = null;
  if (regenerateSlips) {
    const [latestSlip] = db
      .select({ invoiceNo: invoices.invoiceNo })
      .from(invoices)
      .where(eq(invoices.settingsId, id))
      .orderBy(desc(invoices.sortOrder), desc(invoices.id))
      .limit(1)
      .all();

    const baseInvoiceNumber = computeNextBaseInvoiceNumber(latestSlip?.invoiceNo);

    drafts = generateInvoiceSlipsDraft({
      count: parsed.data.slipCount,
      endYear: parsed.data.lastMonthYear,
      endMonth: parsed.data.lastMonthMonth,
      dueDay: parsed.data.lastMonthDay,
      prefix: INVOICE_FIXED.prefix,
      baseInvoiceNumber,
      minStep: INVOICE_FIXED.minStep,
      maxStep: INVOICE_FIXED.maxStep,
      buyer: INVOICE_FIXED.buyerCompany,
      seed: "docs-ssot",
    });

    try {
      const rates = await Promise.all(
        drafts.map((draft) => fetchHistoricalExchangeRate(draft.dueDateIso)),
      );
      drafts.forEach((draft, idx) => {
        const rate = rates[idx];
        if (rate !== undefined) {
          draft.exchangeRate = rate;
        }
      });
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Failed to fetch live historical FX rates for regenerated slips.",
      };
    }
  }

  try {
    const updated = db.transaction((tx) => {
      const info = tx.update(invoiceSettings).set(fields).where(eq(invoiceSettings.id, id)).run();
      if (info.changes === 0) {
        return false;
      }

      if (drafts) {
        tx.delete(invoices).where(eq(invoices.settingsId, id)).run();
        if (drafts.length > 0) {
          tx.insert(invoices)
            .values(drafts.map((d) => ({ settingsId: id, ...d })))
            .run();
        }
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
  if (rows.length === 0) {
    return { ok: true, updatedCount: 0 };
  }

  try {
    const updates = await Promise.all(
      rows.map(async (row) => ({
        id: row.id,
        rate: await fetchHistoricalExchangeRate(row.dueDateIso),
      })),
    );

    db.transaction((tx) => {
      for (const item of updates) {
        tx.update(invoices).set({ exchangeRate: item.rate }).where(eq(invoices.id, item.id)).run();
      }
    });

    revalidatePath("/invoices");
    return { ok: true, updatedCount: updates.length };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to sync FX rates from currency APIs.",
    };
  }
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
