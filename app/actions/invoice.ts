"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStudioDb } from "@/db";
import { candidates } from "@/db/candidates/schema";
import { getInvoicesData } from "@/db/invoice/queries";
import { invoiceSettings, invoices } from "@/db/invoice/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  parseSchemaInput,
} from "@/lib/actions/helpers";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import {
  computeNextBaseInvoiceNumber,
  computeUsdAmount,
  fetchHistoricalExchangeRate,
  generateInvoiceSlipsDraft,
} from "@/lib/invoice/format";
import { invoiceSettingsSchema } from "@/lib/validators/invoice";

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

  const [candidate] = db
    .select()
    .from(candidates)
    .where(eq(candidates.id, fields.candidateId))
    .limit(1)
    .all();

  if (!candidate) {
    return { ok: false, error: "Selected candidate does not exist." };
  }

  let drafts: ReturnType<typeof generateInvoiceSlipsDraft> | null = null;
  if (regenerateSlips) {
    const existingRows = db
      .select({ invoiceNo: invoices.invoiceNo })
      .from(invoices)
      .where(eq(invoices.candidateId, fields.candidateId))
      .all();

    let maxInvoiceNum = 0;
    for (const row of existingRows) {
      const match = row.invoiceNo.trim().match(/(\d+)$/);
      if (match) {
        const num = Number.parseInt(match[1], 10);
        if (Number.isFinite(num) && num > maxInvoiceNum) {
          maxInvoiceNum = num;
        }
      }
    }

    const baseInvoiceNumber =
      maxInvoiceNum > 0
        ? computeNextBaseInvoiceNumber(String(maxInvoiceNum), Math.random) +
          parsed.data.slipCount * INVOICE_FIXED.maxStep
        : computeNextBaseInvoiceNumber(null, Math.random);

    drafts = generateInvoiceSlipsDraft({
      count: parsed.data.slipCount,
      endYear: parsed.data.lastMonthYear,
      endMonth: parsed.data.lastMonthMonth,
      dueDay: parsed.data.lastMonthDay,
      monthlyAmountInr: candidate.monthlyCompensationInr,
      prefix: INVOICE_FIXED.prefix,
      baseInvoiceNumber,
      minStep: INVOICE_FIXED.minStep,
      maxStep: INVOICE_FIXED.maxStep,
      buyer: INVOICE_FIXED.buyerCompany,
      seed: null,
    });

    try {
      const rates = await Promise.all(
        drafts.map((draft) => fetchHistoricalExchangeRate(draft.dueDateIso)),
      );
      drafts.forEach((draft, idx) => {
        const rate = rates[idx];
        if (rate !== undefined) {
          draft.exchangeRate = rate;
          draft.amountUsd = computeUsdAmount(draft.amountInr, rate);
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

      if (drafts && drafts.length > 0) {
        for (const d of drafts) {
          tx.insert(invoices)
            .values({
              settingsId: id,
              candidateId: fields.candidateId,
              ...d,
            })
            .onConflictDoUpdate({
              target: [invoices.candidateId, invoices.dueDateIso],
              set: {
                settingsId: id,
                sortOrder: d.sortOrder,
                invoiceNo: d.invoiceNo,
                monthLabel: d.monthLabel,
                buyer: d.buyer,
                issueDate: d.issueDate,
                dueDate: d.dueDate,
                paymentDate: d.paymentDate,
                exchangeRate: d.exchangeRate,
                amountInr: d.amountInr,
                amountUsd: d.amountUsd,
                metadataDateIso: d.metadataDateIso,
              },
            })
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
  revalidatePath("/banks");
  revalidatePath("/");
  return { ok: true };
}

export async function syncInvoiceFxRatesAction(): Promise<InvoiceActionResult> {
  const db = getStudioDb();
  const [settings] = db.select().from(invoiceSettings).limit(1).all();
  if (!settings) {
    return { ok: false, error: "Invoice settings missing." };
  }

  const activeData = getInvoicesData(db);
  if (activeData.invoices.length === 0) {
    return { ok: true, updatedCount: 0 };
  }

  const activeIds = activeData.invoices.map((item) => item.id);
  const rows = db
    .select()
    .from(invoices)
    .where(eq(invoices.candidateId, settings.candidateId))
    .all()
    .filter((row) => activeIds.includes(row.id));

  try {
    const updates = await Promise.all(
      rows.map(async (row) => {
        const rate = await fetchHistoricalExchangeRate(row.dueDateIso);
        return {
          id: row.id,
          rate,
          amountUsd: computeUsdAmount(row.amountInr, rate),
        };
      }),
    );

    db.transaction((tx) => {
      for (const item of updates) {
        tx.update(invoices)
          .set({ exchangeRate: item.rate, amountUsd: item.amountUsd })
          .where(eq(invoices.id, item.id))
          .run();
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
