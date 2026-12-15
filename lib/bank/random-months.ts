import { isValid, parse } from "date-fns";
import { parseBankTxnDate } from "@/lib/bank/format";
import type { StatementPeriodRange } from "@/lib/types/bank";
import { pad2 } from "@/lib/utils";

export interface UncoveredMonthSlot {
  key: string;
  year: number;
  month: number;
  minDay: number;
  maxDay: number;
}

function parseIsoOrLedgerDate(raw?: string): Date | null {
  if (!raw?.trim()) return null;
  const iso = parse(raw.trim(), "yyyy-MM-dd", new Date());
  if (isValid(iso)) return iso;
  const slash = parse(raw.trim(), "dd/MM/yyyy", new Date());
  if (isValid(slash)) return slash;
  return parseBankTxnDate(raw);
}

export function resolveUncoveredMonths(params: {
  invoiceDates: string[];
  existingTransactions: Array<{ txnDate: string; isSalary?: boolean }>;
  periodRange?: StatementPeriodRange;
  accountOpeningDate?: string;
  today: Date;
}): UncoveredMonthSlot[] {
  const { invoiceDates, existingTransactions, periodRange, accountOpeningDate, today } = params;

  const coveredMonths = new Set<string>();
  for (const txn of existingTransactions) {
    if (txn.isSalary) continue;
    const d = parseBankTxnDate(txn.txnDate);
    if (d) coveredMonths.add(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  }

  const openingDt = parseIsoOrLedgerDate(accountOpeningDate);
  const fromDt = parseIsoOrLedgerDate(periodRange?.fromIso);
  const toDt = parseIsoOrLedgerDate(periodRange?.toIso) ?? today;

  let startMonth: Date;
  if (fromDt) {
    startMonth = new Date(fromDt.getFullYear(), fromDt.getMonth(), 1);
  } else {
    const knownDates = [
      ...invoiceDates.map((d) => parseIsoOrLedgerDate(d)),
      ...existingTransactions.map((t) => parseBankTxnDate(t.txnDate)),
    ].filter((d): d is Date => d !== null);

    if (knownDates.length > 0) {
      knownDates.sort((a, b) => a.getTime() - b.getTime());
      startMonth = new Date(knownDates[0]!.getFullYear(), knownDates[0]!.getMonth(), 1);
    } else {
      startMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    }
  }

  if (openingDt) {
    const openingMonthStart = new Date(openingDt.getFullYear(), openingDt.getMonth(), 1);
    if (openingMonthStart > startMonth) startMonth = openingMonthStart;
  }

  const endMonth = new Date(toDt.getFullYear(), toDt.getMonth(), 1);
  const slots: UncoveredMonthSlot[] = [];

  for (
    let cursor = new Date(startMonth);
    cursor <= endMonth;
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
  ) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth() + 1;
    const key = `${year}-${pad2(month)}`;
    if (coveredMonths.has(key)) continue;

    const daysInMonth = new Date(year, month, 0).getDate();
    let minDay = 1;
    if (openingDt && openingDt.getFullYear() === year && openingDt.getMonth() + 1 === month) {
      minDay = Math.max(minDay, openingDt.getDate());
    }
    if (fromDt && fromDt.getFullYear() === year && fromDt.getMonth() + 1 === month) {
      minDay = Math.max(minDay, fromDt.getDate());
    }

    let maxDay = daysInMonth;
    if (toDt.getFullYear() === year && toDt.getMonth() + 1 === month) {
      maxDay = Math.min(maxDay, toDt.getDate());
    }
    if (minDay <= maxDay) {
      slots.push({ key, year, month, minDay, maxDay });
    }
  }

  return slots;
}
