import { asc, eq } from "drizzle-orm";
import type { StudioDbClient } from "../index";
import { invoices } from "../invoice/schema";
import { bankTransactions, banks } from "./schema";
import { syncCandidateInvoiceSalariesToBank } from "./salary-sync";
import { parseBankTxnDate } from "@/lib/bank/format";
import { generateRandomBankTransactions } from "@/lib/bank/random-transactions";
import type { StatementPeriodRange } from "@/lib/types/bank";

/**
 * Syncs candidate salary credits and additively inserts realistic random UPI
 * transactions ONLY for uncovered months within `periodRange`, preserving every
 * previously persisted transaction verbatim.
 */
export function ensureRandomBankTransactionsForRange(
  bankId: number,
  periodRange: StatementPeriodRange | undefined,
  db: StudioDbClient,
  options: { seed?: number | string | null; today?: Date } = {},
): { insertedCount: number } {
  syncCandidateInvoiceSalariesToBank(bankId, db);

  return db.transaction((tx) => {
    const [bank] = tx.select().from(banks).where(eq(banks.id, bankId)).limit(1).all();
    if (!bank) {
      throw new Error("Bank profile not found.");
    }

    const candidateInvoices = tx
      .select()
      .from(invoices)
      .where(eq(invoices.candidateId, bank.candidateId))
      .orderBy(asc(invoices.dueDateIso), asc(invoices.id))
      .all();

    const currentTxns = tx
      .select()
      .from(bankTransactions)
      .where(eq(bankTransactions.bankId, bankId))
      .orderBy(asc(bankTransactions.sortOrder), asc(bankTransactions.id))
      .all();

    const isSalaryTxn = (txn: (typeof currentTxns)[number]): boolean =>
      txn.invoiceId !== null || (txn.credit > 0 && /ontop|inwremit/i.test(txn.details));

    const generated = generateRandomBankTransactions({
      bankSlug: bank.slug,
      openingBalance: bank.openingBalance,
      invoiceDates: candidateInvoices.map((inv) => inv.dueDate),
      existingTransactions: currentTxns.map((t) => ({
        txnDate: t.txnDate,
        debit: t.debit,
        credit: t.credit,
        isSalary: isSalaryTxn(t),
      })),
      periodRange,
      accountOpeningDate: bank.accountOpeningDate,
      seed: options.seed ?? null,
      today: options.today,
    });

    if (generated.length === 0) {
      return { insertedCount: 0 };
    }

    tx.insert(bankTransactions)
      .values(
        generated.map((item, idx) => ({
          bankId,
          invoiceId: null,
          sortOrder: currentTxns.length + idx + 1,
          txnDate: item.txnDate,
          details: item.details,
          debit: item.debit,
          credit: item.credit,
        })),
      )
      .run();

    const allTxns = tx
      .select()
      .from(bankTransactions)
      .where(eq(bankTransactions.bankId, bankId))
      .orderBy(asc(bankTransactions.sortOrder), asc(bankTransactions.id))
      .all();

    const sorted = [...allTxns].sort((a, b) => {
      const aTime = parseBankTxnDate(a.txnDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bTime = parseBankTxnDate(b.txnDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.id - b.id;
    });

    sorted.forEach((txn, idx) => {
      const nextOrder = idx + 1;
      if (txn.sortOrder !== nextOrder) {
        tx.update(bankTransactions)
          .set({ sortOrder: nextOrder })
          .where(eq(bankTransactions.id, txn.id))
          .run();
      }
    });

    return { insertedCount: generated.length };
  });
}
