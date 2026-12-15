import {
  prepareBankStatementExportAction,
  recordBankStatementHistoryAction,
} from "@/app/actions/bank-transactions";
import { filterBankLedgerForPeriod, formatStatementTimestamp } from "@/lib/bank/format";
import type { BankDTO, StatementPeriodRange } from "@/lib/types/bank";

export async function exportBankStatementPdf(params: {
  bank: BankDTO;
  periodRange: StatementPeriodRange;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const { bank, periodRange } = params;
  const prepared = await prepareBankStatementExportAction(bank.id, bank.slug, periodRange);
  if (!prepared.ok) {
    return { ok: false, error: prepared.error };
  }

  const [{ loadBrowserAssets }, { buildBankStatementPdf }] = await Promise.all([
    import("@/lib/pdf/browser-assets"),
    import("@/lib/pdf/bank-statement"),
  ]);
  const freshBank = prepared.bank;
  const assets = await loadBrowserAssets([freshBank.logoPath, freshBank.watermarkPath]);
  const doc = buildBankStatementPdf({ bank: freshBank, assets, periodRange });
  const { filename, displayDateStr } = formatStatementTimestamp(new Date(), {
    slug: freshBank.slug,
    accountNumber: freshBank.accountNumber,
  });
  doc.save(filename);

  const exportFiltered = filterBankLedgerForPeriod(
    freshBank.openingBalance,
    freshBank.transactions,
    periodRange,
  );
  await recordBankStatementHistoryAction(
    {
      bankId: freshBank.id,
      fileName: filename,
      openingBalance: exportFiltered.openingBalance,
      totalCredits: exportFiltered.ledger.totalCredits,
      totalDebits: exportFiltered.ledger.totalDebits,
      endingBalance: exportFiltered.ledger.endingBalance,
      transactionCount: exportFiltered.ledger.transactions.length,
      generatedAt: displayDateStr,
    },
    freshBank.slug,
  );

  return {
    ok: true,
    message: `Exported ${filename} (${exportFiltered.statementPeriodLabel}).`,
  };
}
