import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate } from "../candidates/seed";
import { invoiceSettings, invoices } from "./schema";
import { DEFAULT_OFFLINE_SEED_RATE, INVOICE_FIXED } from "@/lib/invoice/constants";
import {
  computeUsdAmount,
  fetchHistoricalExchangeRate,
  generateInvoiceSlipsDraft,
  getDefaultAnchorDate,
} from "@/lib/invoice/format";

export async function prepareInvoiceSeedRates(
  slipDrafts: ReturnType<typeof generateInvoiceSlipsDraft>,
  fetchFx: boolean,
): Promise<void> {
  if (!fetchFx || slipDrafts.length === 0) {
    return;
  }
  const rates = await Promise.all(
    slipDrafts.map(async (draft) => {
      try {
        return await fetchHistoricalExchangeRate(draft.dueDateIso);
      } catch {
        return DEFAULT_OFFLINE_SEED_RATE;
      }
    }),
  );
  slipDrafts.forEach((draft, idx) => {
    const rate = rates[idx] ?? DEFAULT_OFFLINE_SEED_RATE;
    draft.exchangeRate = rate;
    draft.amountUsd = computeUsdAmount(draft.amountInr, rate);
  });
}

export function insertInvoiceSeedRows(
  db: StudioDbOrTx,
  options: {
    reset?: boolean;
    candidateId?: number;
    monthlyAmountInr?: number;
    prefetchedDrafts?: ReturnType<typeof generateInvoiceSlipsDraft>;
  } = {},
): { seeded: boolean } {
  const { reset = false } = options;

  const existing = db.select().from(invoiceSettings).limit(1).all();
  if (existing.length > 0 && !reset) {
    return { seeded: false };
  }

  if (reset) {
    db.delete(invoices).run();
    db.delete(invoiceSettings).run();
  }

  const candidate = options.candidateId ? null : ensureDefaultCandidate(db);
  const candidateId = options.candidateId ?? candidate!.id;
  const monthlyAmountInr = options.monthlyAmountInr ?? candidate?.monthlyCompensationInr ?? 92000;
  const anchor = getDefaultAnchorDate();

  const [settings] = db
    .insert(invoiceSettings)
    .values({
      candidateId,
      slipCount: 6,
      lastMonthYear: anchor.year,
      lastMonthMonth: anchor.month,
      lastMonthDay: anchor.day,
    })
    .returning()
    .all();

  const slipDrafts =
    options.prefetchedDrafts ??
    generateInvoiceSlipsDraft({
      count: settings.slipCount,
      endYear: settings.lastMonthYear,
      endMonth: settings.lastMonthMonth,
      dueDay: settings.lastMonthDay,
      monthlyAmountInr,
      prefix: INVOICE_FIXED.prefix,
      baseInvoiceNumber: INVOICE_FIXED.defaultBaseInvoiceNumber,
      minStep: INVOICE_FIXED.minStep,
      maxStep: INVOICE_FIXED.maxStep,
      buyer: INVOICE_FIXED.buyerCompany,
      defaultExchangeRate: DEFAULT_OFFLINE_SEED_RATE,
      seed: "docs-ssot",
    });

  db.insert(invoices)
    .values(
      slipDrafts.map((draft) => ({
        settingsId: settings.id,
        candidateId,
        ...draft,
      })),
    )
    .run();

  return { seeded: true };
}

export async function seedInvoiceDatabase(
  db: StudioDbOrTx = getStudioDb(),
  options: { reset?: boolean; fetchFx?: boolean; candidateId?: number } = {},
): Promise<{ seeded: boolean }> {
  const { reset = false, fetchFx = true, candidateId } = options;

  const existing = db.select().from(invoiceSettings).limit(1).all();
  if (existing.length > 0 && !reset) {
    return { seeded: false };
  }

  const anchor = getDefaultAnchorDate();
  const slipDrafts = generateInvoiceSlipsDraft({
    count: 6,
    endYear: anchor.year,
    endMonth: anchor.month,
    dueDay: anchor.day,
    monthlyAmountInr: 92000,
    prefix: INVOICE_FIXED.prefix,
    baseInvoiceNumber: INVOICE_FIXED.defaultBaseInvoiceNumber,
    minStep: INVOICE_FIXED.minStep,
    maxStep: INVOICE_FIXED.maxStep,
    buyer: INVOICE_FIXED.buyerCompany,
    defaultExchangeRate: DEFAULT_OFFLINE_SEED_RATE,
    seed: "docs-ssot",
  });

  await prepareInvoiceSeedRates(slipDrafts, fetchFx);
  return insertInvoiceSeedRows(db, { reset, candidateId, prefetchedDrafts: slipDrafts });
}
