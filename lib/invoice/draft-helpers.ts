import { eq } from "drizzle-orm";
import type { StudioDbClient } from "@/db";
import { invoices } from "@/db/invoice/schema";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import {
  computeNextBaseInvoiceNumber,
  computeUsdAmount,
  fetchHistoricalExchangeRate,
  generateInvoiceSlipsDraft,
} from "@/lib/invoice/format";
import type { GeneratedSlipDraft } from "@/lib/types/invoice";

export async function generateLiveCandidateInvoiceDrafts(params: {
  db: StudioDbClient;
  candidateId: number;
  monthlyCompensationInr: number;
  slipCount: number;
  lastMonthYear: number;
  lastMonthMonth: number;
  lastMonthDay: number;
}): Promise<GeneratedSlipDraft[]> {
  const {
    db,
    candidateId,
    monthlyCompensationInr,
    slipCount,
    lastMonthYear,
    lastMonthMonth,
    lastMonthDay,
  } = params;

  const existingRows = db
    .select({ invoiceNo: invoices.invoiceNo })
    .from(invoices)
    .where(eq(invoices.candidateId, candidateId))
    .all();

  let maxInvoiceNum = 0;
  for (const row of existingRows) {
    const match = row.invoiceNo.trim().match(/(\d+)$/);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxInvoiceNum) maxInvoiceNum = num;
    }
  }

  const baseInvoiceNumber =
    maxInvoiceNum > 0
      ? computeNextBaseInvoiceNumber(String(maxInvoiceNum), Math.random) +
        slipCount * INVOICE_FIXED.maxStep
      : computeNextBaseInvoiceNumber(null, Math.random);

  const drafts = generateInvoiceSlipsDraft({
    count: slipCount,
    endYear: lastMonthYear,
    endMonth: lastMonthMonth,
    dueDay: lastMonthDay,
    monthlyAmountInr: monthlyCompensationInr,
    prefix: INVOICE_FIXED.prefix,
    baseInvoiceNumber,
    minStep: INVOICE_FIXED.minStep,
    maxStep: INVOICE_FIXED.maxStep,
    buyer: INVOICE_FIXED.buyerCompany,
    seed: null,
  });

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

  return drafts;
}
