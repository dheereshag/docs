import { asc, eq } from "drizzle-orm";
import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import { invoices } from "../invoice/schema";
import { bankStatementHistory, bankTransactions, banks } from "./schema";
import {
  buildOntopSalaryDetails,
  parseBankTxnDate,
  toBankTxnDateFromPaymentDate,
} from "@/lib/bank/format";
import type { BankDTO, BankStatementHistoryDTO } from "@/lib/types/bank";

export function getAllBanks(db: StudioDbClient = getStudioDb()): BankDTO[] {
  const rows = db.query.banks
    .findMany({
      with: {
        candidate: true,
        transactions: { orderBy: { sortOrder: "asc", id: "asc" } },
        statementHistory: { orderBy: { id: "desc" } },
      },
      orderBy: { id: "asc" },
    })
    .sync();

  return rows.flatMap((row) =>
    row.candidate
      ? [
          {
            ...row,
            candidate: toCandidateDto(row.candidate),
            transactions: row.transactions,
            statementHistory: row.statementHistory,
          },
        ]
      : [],
  );
}

export function getBankBySlug(slug: string, db: StudioDbClient = getStudioDb()): BankDTO | null {
  const row = db.query.banks
    .findFirst({
      where: { slug },
      with: {
        candidate: true,
        transactions: { orderBy: { sortOrder: "asc", id: "asc" } },
        statementHistory: { orderBy: { id: "desc" } },
      },
    })
    .sync();

  if (!row?.candidate) {
    return null;
  }

  return {
    ...row,
    candidate: toCandidateDto(row.candidate),
    transactions: row.transactions,
    statementHistory: row.statementHistory,
  };
}

export interface SalarySyncResult {
  linkedCount: number;
  insertedCount: number;
  totalInvoices: number;
}

/**
 * Synchronizes candidate's generated invoices into a bank's transactions ledger:
 * - Links existing unlinked Ontop credit rows from the same month/year to their invoice.
 * - Inserts missing salary credit transactions using the invoice's `paymentDate` and `amountInr`.
 * - Re-sorts ledger rows chronologically by transaction date when new rows are added.
 */
export function syncCandidateInvoiceSalariesToBank(
  bankId: number,
  db: StudioDbClient = getStudioDb(),
): SalarySyncResult {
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

    if (candidateInvoices.length === 0) {
      return { linkedCount: 0, insertedCount: 0, totalInvoices: 0 };
    }

    const existingTxns = tx
      .select()
      .from(bankTransactions)
      .where(eq(bankTransactions.bankId, bankId))
      .orderBy(asc(bankTransactions.sortOrder), asc(bankTransactions.id))
      .all();

    const linkedInvoiceIds = new Set<number>();
    for (const txn of existingTxns) {
      if (txn.invoiceId !== null) {
        linkedInvoiceIds.add(txn.invoiceId);
      }
    }

    let linkedCount = 0;
    let insertedCount = 0;

    for (const inv of candidateInvoices) {
      if (linkedInvoiceIds.has(inv.id)) {
        continue;
      }

      const targetTxnDate = toBankTxnDateFromPaymentDate(inv.paymentDate);
      const targetParsed = parseBankTxnDate(targetTxnDate);

      const matchingUnlinked = existingTxns.find((txn) => {
        if (txn.invoiceId !== null || txn.credit <= 0) {
          return false;
        }
        if (!/ontop|inwremit/i.test(txn.details)) {
          return false;
        }
        const txnParsed = parseBankTxnDate(txn.txnDate);
        if (!txnParsed || !targetParsed) {
          return false;
        }
        return (
          txnParsed.getFullYear() === targetParsed.getFullYear() &&
          txnParsed.getMonth() === targetParsed.getMonth()
        );
      });

      if (matchingUnlinked) {
        tx.update(bankTransactions)
          .set({ invoiceId: inv.id })
          .where(eq(bankTransactions.id, matchingUnlinked.id))
          .run();
        matchingUnlinked.invoiceId = inv.id;
        linkedInvoiceIds.add(inv.id);
        linkedCount += 1;
      } else {
        tx.insert(bankTransactions)
          .values({
            bankId,
            invoiceId: inv.id,
            sortOrder: existingTxns.length + insertedCount + 1,
            txnDate: targetTxnDate,
            details: buildOntopSalaryDetails(inv.invoiceNo),
            debit: 0,
            credit: inv.amountInr,
          })
          .run();
        linkedInvoiceIds.add(inv.id);
        insertedCount += 1;
      }
    }

    if (insertedCount > 0) {
      const updatedTxns = tx
        .select()
        .from(bankTransactions)
        .where(eq(bankTransactions.bankId, bankId))
        .orderBy(asc(bankTransactions.sortOrder), asc(bankTransactions.id))
        .all();

      const sorted = [...updatedTxns].sort((a, b) => {
        const aTime = parseBankTxnDate(a.txnDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const bTime = parseBankTxnDate(b.txnDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) {
          return aTime - bTime;
        }
        if (a.sortOrder !== b.sortOrder) {
          return a.sortOrder - b.sortOrder;
        }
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
    }

    return {
      linkedCount,
      insertedCount,
      totalInvoices: candidateInvoices.length,
    };
  });
}

export function recordBankStatementHistory(
  params: Omit<BankStatementHistoryDTO, "id">,
  db: StudioDbClient = getStudioDb(),
): BankStatementHistoryDTO {
  const [inserted] = db.insert(bankStatementHistory).values(params).returning().all();
  return inserted;
}
