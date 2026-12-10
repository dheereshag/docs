import { getAllBanks, getBankBySlug } from "@/db/bank/queries";
import { computeBankLedger, formatInrCurrency, formatStatementTimestamp } from "@/lib/bank/format";
import { buildBankStatementPdf } from "@/lib/pdf/bank-statement";
import { loadNodeAssets } from "@/lib/pdf/node-assets";
import { writePdfToOutput } from "./utils";

export function runGenerateBanks(slugArg?: string): void {
  const banks = slugArg
    ? [getBankBySlug(slugArg)].filter((b): b is NonNullable<typeof b> => b !== null)
    : getAllBanks();

  if (banks.length === 0) {
    throw new Error(
      slugArg ? `Bank "${slugArg}" not found.` : "No banks configured in data/studio.db.",
    );
  }

  for (const bank of banks) {
    const assets = loadNodeAssets([bank.logoPath, bank.watermarkPath]);
    const doc = buildBankStatementPdf({ bank, assets });
    const { filename } = formatStatementTimestamp();
    const { outputPath, sizeBytes } = writePdfToOutput(doc, `banks/${bank.slug}/${filename}`);
    const ledger = computeBankLedger(bank.openingBalance, bank.transactions);

    console.log(
      `Generated [${bank.slug}] ${filename} -> ${outputPath} (${(sizeBytes / 1024).toFixed(2)} KB)`,
    );
    console.log(
      `  Holder: ${bank.candidate.fullName} | Txns: ${ledger.transactions.length} | Credits: ${formatInrCurrency(ledger.totalCredits, bank.currency)} | Debits: ${formatInrCurrency(ledger.totalDebits, bank.currency)} | Ending: ${formatInrCurrency(ledger.endingBalance, bank.currency)}${bank.password ? " | Password Protected" : ""}`,
    );
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/generate-bank.ts")) {
  const bankFlag = process.argv.find((arg) => arg.startsWith("--bank="));
  runGenerateBanks(bankFlag?.split("=")[1]);
}
