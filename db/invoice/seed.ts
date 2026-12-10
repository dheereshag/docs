import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate } from "../candidates/seed";
import { invoiceSettings, invoices } from "./schema";
import { fetchHistoricalExchangeRate, generateInvoiceSlipsDraft } from "@/lib/invoice/format";

export async function prepareInvoiceSeedRates(
  slipDrafts: ReturnType<typeof generateInvoiceSlipsDraft>,
  fallbackExchangeRate: number,
  fetchFx: boolean,
): Promise<void> {
  if (!fetchFx || slipDrafts.length === 0) {
    return;
  }
  const rates = await Promise.all(
    slipDrafts.map((draft) => fetchHistoricalExchangeRate(draft.dueDateIso, fallbackExchangeRate)),
  );
  slipDrafts.forEach((draft, idx) => {
    draft.exchangeRate = rates[idx] ?? fallbackExchangeRate;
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
      buyerCompany: "Amoeba Global FZ LLC",
      buyerAddress: "PO Box 10055, Ras Al Khaimah UNITED ARAB EMIRATES",
      buyerTaxId: "0000004036244",
      slipCount: 6,
      lastMonthYear: 2026,
      lastMonthMonth: 10,
      lastMonthDay: 5,
      prefix: "ONTOP",
      baseInvoiceNumber: 1074823,
      minStep: 35000,
      maxStep: 48000,
      fallbackExchangeRate: 82.15,
      companyName: "Ontop Holdings Inc",
      companyAddress:
        "Ontop Holdings Inc. - 251 Little Falls Drive, Wilmington, New Castle County, Delaware, 19808 | www.getontop.com",
      pdfTitle: "Invoice",
      pdfAuthor: "Ontop Holdings Inc",
      pdfCreator: "Ontop Holdings Inc",
      pdfProducer: "iText® 5.5.13.3 ©2000-2026 iText Group NV (AGPL-version)",
      pdfSubject: "Contract",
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
      prefix: settings.prefix,
      baseInvoiceNumber: settings.baseInvoiceNumber,
      minStep: settings.minStep,
      maxStep: settings.maxStep,
      buyer: settings.buyerCompany,
      fallbackExchangeRate: settings.fallbackExchangeRate,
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
    prefix: "ONTOP",
    baseInvoiceNumber: 1074823,
    minStep: 35000,
    maxStep: 48000,
    buyer: "Amoeba Global FZ LLC",
    fallbackExchangeRate: 82.15,
    seed: "docs-ssot",
  });

  await prepareInvoiceSeedRates(slipDrafts, 82.15, fetchFx);
  return insertInvoiceSeedRows(db, { reset, candidateId, prefetchedDrafts: slipDrafts });
}
