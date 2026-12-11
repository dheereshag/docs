import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate } from "../candidates/seed";
import { invoiceSettings, invoices } from "./schema";
import { DEFAULT_OFFLINE_SEED_RATE, INVOICE_FIXED } from "@/lib/invoice/constants";
import { fetchHistoricalExchangeRate, generateInvoiceSlipsDraft } from "@/lib/invoice/format";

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
    draft.exchangeRate = rates[idx] ?? DEFAULT_OFFLINE_SEED_RATE;
  });
}

export function insertInvoiceSeedRows(
  db: StudioDbOrTx,
  options: {
    reset?: boolean;
    candidateId?: number;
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

  const candidateId = options.candidateId ?? ensureDefaultCandidate(db).id;

  const [settings] = db
    .insert(invoiceSettings)
    .values({
      candidateId,
      slipCount: 6,
      lastMonthYear: 2026,
      lastMonthMonth: 10,
      lastMonthDay: 5,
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

  const slipDrafts = generateInvoiceSlipsDraft({
    count: 6,
    endYear: 2026,
    endMonth: 10,
    dueDay: 5,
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
