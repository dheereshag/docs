import { getStudioDb, type StudioDbClient } from "./index";
import { seedAttentiveDatabase } from "./attentive/seed";
import { attentiveSettings } from "./attentive/schema";
import { resetBankTransactionsOnly, seedBankDatabase } from "./bank/seed";
import { bankStatementHistory, bankTransactions, banks } from "./bank/schema";
import { candidates } from "./candidates/schema";
import { ensureDefaultCandidate, ensureSecondaryIdfcCandidate } from "./candidates/seed";
import { insertInvoiceSeedRows, prepareInvoiceSeedRates } from "./invoice/seed";
import { invoiceSettings, invoices } from "./invoice/schema";
import { seedTaxhoaDatabase } from "./taxhoa/seed";
import { taxhoaHikes, taxhoaLetters, taxhoaSettings } from "./taxhoa/schema";
import { DEFAULT_OFFLINE_SEED_RATE, INVOICE_FIXED } from "@/lib/invoice/constants";
import { generateInvoiceSlipsDraft, getDefaultAnchorDate } from "@/lib/invoice/format";

export async function seedStudioDatabase(
  db: StudioDbClient = getStudioDb(),
  options: { reset?: boolean; resetTransactions?: boolean; fetchFx?: boolean } = {},
): Promise<{
  taxhoaSeeded: boolean;
  invoiceSeeded: boolean;
  bankSeeded: boolean;
  attentiveSeeded: boolean;
  transactionsReset?: boolean;
}> {
  const { reset = false, resetTransactions = false, fetchFx = true } = options;

  const existingInvoices = db.select().from(invoiceSettings).limit(1).all();
  let prefetchedDrafts: ReturnType<typeof generateInvoiceSlipsDraft> | undefined;
  if (existingInvoices.length === 0 || reset) {
    const anchor = getDefaultAnchorDate();
    prefetchedDrafts = generateInvoiceSlipsDraft({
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
    await prepareInvoiceSeedRates(prefetchedDrafts, fetchFx);
  }

  return db.transaction((tx) => {
    if (reset) {
      tx.delete(attentiveSettings).run();
      tx.delete(taxhoaHikes).run();
      tx.delete(taxhoaLetters).run();
      tx.delete(taxhoaSettings).run();
      tx.delete(bankStatementHistory).run();
      tx.delete(bankTransactions).run();
      tx.delete(banks).run();
      tx.delete(invoices).run();
      tx.delete(invoiceSettings).run();
      tx.delete(candidates).run();
    }

    const candidate = ensureDefaultCandidate(tx);
    const idfcCandidate = ensureSecondaryIdfcCandidate(tx);
    const { seeded: taxhoaSeeded } = seedTaxhoaDatabase(tx, {
      reset: false,
      candidateId: candidate.id,
    });
    const { seeded: invoiceSeeded } = insertInvoiceSeedRows(tx, {
      reset: false,
      candidateId: candidate.id,
      monthlyAmountInr: candidate.monthlyCompensationInr,
      prefetchedDrafts,
    });
    const { seeded: bankSeeded } = seedBankDatabase(tx, {
      reset: false,
      candidateId: candidate.id,
      idfcCandidateId: idfcCandidate.id,
    });
    const { seeded: attentiveSeeded } = seedAttentiveDatabase(tx, {
      reset: false,
      candidateId: idfcCandidate.id,
    });

    if (resetTransactions && !reset && !bankSeeded) {
      resetBankTransactionsOnly(tx);
      return { taxhoaSeeded, invoiceSeeded, bankSeeded, attentiveSeeded, transactionsReset: true };
    }

    return { taxhoaSeeded, invoiceSeeded, bankSeeded, attentiveSeeded };
  });
}

const isDirectExecution =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.replace(/\\/g, "/").endsWith("db/seed.ts");

if (isDirectExecution) {
  const reset = process.argv.includes("--reset");
  const resetTransactions = process.argv.includes("--reset-transactions");
  const skipFx = process.argv.includes("--offline");
  seedStudioDatabase(getStudioDb(), { reset, resetTransactions, fetchFx: !skipFx })
    .then((res) => {
      console.log(
        `Studio DB ready at data/studio.db (taxhoa=${res.taxhoaSeeded}, invoice=${res.invoiceSeeded}, bank=${res.bankSeeded}, attentive=${res.attentiveSeeded}${res.transactionsReset ? ", transactionsReset=true" : ""}).`,
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error("Failed to seed studio database:", err);
      process.exit(1);
    });
}
