import { endOfDay, format, isValid, parse, startOfDay, subMonths } from "date-fns";
import { computeBankLedger, parseBankTxnDate } from "@/lib/bank/format";
import type {
  BankLedgerSummary,
  BankTransactionDTO,
  StatementPeriodPreset,
  StatementPeriodRange,
} from "@/lib/types/bank";

/** Derives `YYYY-MM-DD TO YYYY-MM-DD` statement period from ledger transaction dates. */
export function deriveStatementPeriod(
  transactions: ReadonlyArray<{ txnDate: string }>,
  today: Date = new Date(),
): string {
  const dates = transactions
    .map((t) => parseBankTxnDate(t.txnDate))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  if (dates.length === 0) {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    return `${format(start, "yyyy-MM-dd")} TO ${format(today, "yyyy-MM-dd")}`;
  }

  const earliest = dates[0]!;
  const latest = dates[dates.length - 1]!;
  const periodStart = new Date(earliest.getFullYear(), earliest.getMonth(), 1);

  const sameMonthAsToday =
    latest.getFullYear() === today.getFullYear() && latest.getMonth() === today.getMonth();
  const periodEnd = sameMonthAsToday && today > latest ? today : latest;

  return `${format(periodStart, "yyyy-MM-dd")} TO ${format(periodEnd, "yyyy-MM-dd")}`;
}

export function resolveStatementPeriodRange(
  preset: StatementPeriodPreset,
  customRange?: StatementPeriodRange,
  today: Date = new Date(),
): StatementPeriodRange {
  if (preset === "last-1m") {
    return {
      fromIso: format(subMonths(today, 1), "yyyy-MM-dd"),
      toIso: format(today, "yyyy-MM-dd"),
    };
  }
  if (preset === "last-3m") {
    return {
      fromIso: format(subMonths(today, 3), "yyyy-MM-dd"),
      toIso: format(today, "yyyy-MM-dd"),
    };
  }
  if (preset === "last-6m") {
    return {
      fromIso: format(subMonths(today, 6), "yyyy-MM-dd"),
      toIso: format(today, "yyyy-MM-dd"),
    };
  }
  if (preset === "custom") {
    return {
      fromIso: customRange?.fromIso,
      toIso: customRange?.toIso,
    };
  }
  return {};
}

export function filterBankLedgerForPeriod(
  baseOpeningBalance: number,
  transactions: BankTransactionDTO[],
  range?: StatementPeriodRange,
  today: Date = new Date(),
): {
  openingBalance: number;
  transactions: BankTransactionDTO[];
  ledger: BankLedgerSummary;
  statementPeriodLabel: string;
} {
  const parsedFrom = range?.fromIso ? parse(range.fromIso, "yyyy-MM-dd", new Date()) : null;
  const parsedTo = range?.toIso ? parse(range.toIso, "yyyy-MM-dd", new Date()) : null;
  const fromStart = parsedFrom && isValid(parsedFrom) ? startOfDay(parsedFrom) : null;
  const toEnd = parsedTo && isValid(parsedTo) ? endOfDay(parsedTo) : null;

  let rollingOpening = baseOpeningBalance;
  const filtered: BankTransactionDTO[] = [];

  for (const txn of transactions) {
    const dt = parseBankTxnDate(txn.txnDate);
    if (dt && fromStart && dt < fromStart) {
      rollingOpening = Number(
        (rollingOpening + (Number(txn.credit) || 0) - (Number(txn.debit) || 0)).toFixed(2),
      );
      continue;
    }
    if (dt && toEnd && dt > toEnd) {
      continue;
    }
    filtered.push(txn);
  }

  const openingBalance = Number(rollingOpening.toFixed(2));
  const ledger = computeBankLedger(openingBalance, filtered);

  let statementPeriodLabel: string;
  if (fromStart && toEnd) {
    statementPeriodLabel = `${format(fromStart, "yyyy-MM-dd")} TO ${format(toEnd, "yyyy-MM-dd")}`;
  } else if (fromStart) {
    const derivedEnd = deriveStatementPeriod(
      filtered.length > 0 ? filtered : transactions,
      today,
    ).split(" TO ")[1]!;
    statementPeriodLabel = `${format(fromStart, "yyyy-MM-dd")} TO ${derivedEnd}`;
  } else {
    statementPeriodLabel = deriveStatementPeriod(
      filtered.length > 0 ? filtered : transactions,
      today,
    );
  }

  return {
    openingBalance,
    transactions: filtered,
    ledger,
    statementPeriodLabel,
  };
}
