import type { BankLedgerSummary, BankTransactionDTO } from "@/lib/types/bank";
import { pad2 } from "@/lib/utils";

export function formatInrCurrency(amount: number, currency = "INR"): string {
  return `${currency} ${Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function computeBankLedger(
  openingBalance: number,
  transactions: BankTransactionDTO[],
): BankLedgerSummary {
  let runningBalance = openingBalance;
  let totalDebits = 0;
  let totalCredits = 0;

  const computed = transactions.map((txn) => {
    const debit = Number(txn.debit) || 0;
    const credit = Number(txn.credit) || 0;
    totalDebits += debit;
    totalCredits += credit;
    runningBalance = Number((runningBalance + credit - debit).toFixed(2));
    return {
      ...txn,
      debit,
      credit,
      balance: runningBalance,
    };
  });

  return {
    transactions: computed,
    totalDebits: Number(totalDebits.toFixed(2)),
    totalCredits: Number(totalCredits.toFixed(2)),
    endingBalance: Number(runningBalance.toFixed(2)),
  };
}

export function formatStatementTimestamp(date = new Date()): {
  filename: string;
  displayDateStr: string;
} {
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  return {
    filename: `AccountStatement_${day}-${month}-${year} ${hours}_${minutes}_${seconds}.pdf`,
    displayDateStr: `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`,
  };
}
