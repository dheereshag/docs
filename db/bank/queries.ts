import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import { bankStatementHistory } from "./schema";
import { ensureRandomBankTransactionsForRange } from "./random-sync";
import { syncCandidateInvoiceSalariesToBank, type SalarySyncResult } from "./salary-sync";
import type { BankDTO, BankStatementHistoryDTO, StatementPeriodRange } from "@/lib/types/bank";

export { syncCandidateInvoiceSalariesToBank, type SalarySyncResult } from "./salary-sync";
export { ensureRandomBankTransactionsForRange } from "./random-sync";

export function syncBankSalariesWithDefaultDb(bankId: number): SalarySyncResult {
  return syncCandidateInvoiceSalariesToBank(bankId, getStudioDb());
}

export function ensureRandomTxnsWithDefaultDb(
  bankId: number,
  periodRange?: StatementPeriodRange,
): { insertedCount: number } {
  return ensureRandomBankTransactionsForRange(bankId, periodRange, getStudioDb());
}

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

export function recordBankStatementHistory(
  params: Omit<BankStatementHistoryDTO, "id">,
  db: StudioDbClient = getStudioDb(),
): BankStatementHistoryDTO {
  const [inserted] = db.insert(bankStatementHistory).values(params).returning().all();
  return inserted;
}
