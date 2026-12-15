import { getStudioDb } from "@/db";
import {
  ensureRandomBankTransactionsForRange,
  getAllBanks,
  getBankBySlug,
  recordBankStatementHistory,
  syncCandidateInvoiceSalariesToBank,
} from "@/db/bank/queries";
import {
  filterBankLedgerForPeriod,
  formatInrCurrency,
  formatStatementTimestamp,
  resolveStatementPeriodRange,
} from "@/lib/bank/format";
import { buildBankStatementPdf } from "@/lib/pdf/bank-statement";
import { loadNodeAssets } from "@/lib/pdf/node-assets";
import type { StatementPeriodPreset } from "@/lib/types/bank";
import { writePdfToOutput } from "./utils";

const VALID_PERIODS = new Set<StatementPeriodPreset>(["last-1m", "last-3m", "last-6m", "all"]);

export function runGenerateBanks(slugArg?: string, periodArg?: StatementPeriodPreset): void {
  const db = getStudioDb();
  const initialBanks = slugArg
    ? [getBankBySlug(slugArg, db)].filter((b): b is NonNullable<typeof b> => b !== null)
    : getAllBanks(db);

  if (initialBanks.length === 0) {
    throw new Error(
      slugArg ? `Bank "${slugArg}" not found.` : "No banks configured in data/studio.db.",
    );
  }

  const periodRange =
    periodArg && periodArg !== "all" ? resolveStatementPeriodRange(periodArg) : undefined;

  for (const initialBank of initialBanks) {
    const syncResult = syncCandidateInvoiceSalariesToBank(initialBank.id, db);
    const { insertedCount: randomInserted } = ensureRandomBankTransactionsForRange(
      initialBank.id,
      periodRange,
      db,
    );
    const bank = getBankBySlug(initialBank.slug, db) ?? initialBank;
    const assets = loadNodeAssets([bank.logoPath, bank.watermarkPath]);
    const doc = buildBankStatementPdf({ bank, assets, periodRange });
    const { filename, displayDateStr } = formatStatementTimestamp(new Date(), {
      slug: bank.slug,
      accountNumber: bank.accountNumber,
    });
    const { outputPath, sizeBytes } = writePdfToOutput(doc, `banks/${bank.slug}/${filename}`);
    const { openingBalance, ledger } = filterBankLedgerForPeriod(
      bank.openingBalance,
      bank.transactions,
      periodRange,
    );

    recordBankStatementHistory(
      {
        bankId: bank.id,
        candidateId: bank.candidateId,
        fileName: filename,
        openingBalance,
        totalCredits: ledger.totalCredits,
        totalDebits: ledger.totalDebits,
        endingBalance: ledger.endingBalance,
        transactionCount: ledger.transactions.length,
        generatedAt: displayDateStr,
      },
      db,
    );

    console.log(
      `Generated [${bank.slug}] ${filename} -> ${outputPath} (${(sizeBytes / 1024).toFixed(2)} KB)`,
    );
    console.log(
      `  Holder: ${bank.candidate.fullName} | Synced Invoices: +${syncResult.insertedCount} added, ${syncResult.linkedCount} linked | Random: +${randomInserted} | Txns: ${ledger.transactions.length} | Credits: ${formatInrCurrency(ledger.totalCredits, bank.currency)} | Debits: ${formatInrCurrency(ledger.totalDebits, bank.currency)} | Ending: ${formatInrCurrency(ledger.endingBalance, bank.currency)}${bank.password ? " | Password Protected" : ""}`,
    );
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/generate-bank.ts")) {
  const bankFlag = process.argv.find((arg) => arg.startsWith("--bank="));
  const periodFlag = process.argv.find((arg) => arg.startsWith("--period="));
  const rawPeriod = periodFlag?.split("=")[1] as StatementPeriodPreset | undefined;
  const periodArg = rawPeriod && VALID_PERIODS.has(rawPeriod) ? rawPeriod : undefined;
  runGenerateBanks(bankFlag?.split("=")[1], periodArg);
}
