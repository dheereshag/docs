import { format, isValid, parse } from "date-fns";
import type { BankLedgerSummary, BankTransactionDTO } from "@/lib/types/bank";
import { pad2 } from "@/lib/utils";

export {
  deriveStatementPeriod,
  filterBankLedgerForPeriod,
  resolveStatementPeriodRange,
} from "./period";

/** Converts an invoice `dd/MM/yyyy` date into bank ledger `dd MMM yyyy` format. */
export function toBankTxnDateFromInvoiceDate(ddMmYyyy: string): string {
  const parsed = parse(ddMmYyyy.trim(), "dd/MM/yyyy", new Date());
  if (!isValid(parsed)) {
    return ddMmYyyy;
  }
  return format(parsed, "dd MMM yyyy");
}

/** Parses bank ledger `dd MMM yyyy` (or `dd/MM/yyyy`) date strings for chronological sorting. */
export function parseBankTxnDate(txnDate: string): Date | null {
  const trimmed = txnDate.trim();
  const parsedAbbr = parse(trimmed, "dd MMM yyyy", new Date());
  if (isValid(parsedAbbr)) {
    return parsedAbbr;
  }
  const parsedSlash = parse(trimmed, "dd/MM/yyyy", new Date());
  return isValid(parsedSlash) ? parsedSlash : null;
}

/** Builds a standardized Ontop inward remittance narration line for an invoice. */
export function buildOntopSalaryDetails(invoiceNo: string, bankSlug?: string): string {
  const suffix = invoiceNo
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(-6)
    .padStart(6, "0");
  if (bankSlug === "idfc") {
    return `NEFT/INWREMIT/G0822330${suffix}/ONTOP HOLDINGS INC/TRANGLO`;
  }
  return `INWREMIT-G0822330${suffix}-\nONTOP HOLDINGS INC-\nTRANGLO`;
}

/** Converts `"05 Nov 2026"` into IDFC statement `"05-Nov-2026"` format. */
export function formatIdfcTxnDate(txnDate: string): string {
  const parsed = parseBankTxnDate(txnDate);
  if (parsed) {
    return format(parsed, "dd-MMM-yyyy");
  }
  return txnDate.trim().replace(/\s+/g, "-");
}

/** Formats amounts for IDFC tables without currency prefix (e.g. `2,80,000.00`). */
export function formatIdfcAmount(amount: number): string {
  return Number(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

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

export function formatStatementTimestamp(
  date = new Date(),
  options?: { slug?: string; accountNumber?: string },
): {
  filename: string;
  displayDateStr: string;
} {
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  const ms = String(date.getMilliseconds()).padStart(3, "0");

  const filename =
    options?.slug === "idfc" && options.accountNumber
      ? `IDFCFIRSTBankstatement_${options.accountNumber}_${hours}${minutes}${seconds}${ms}.pdf`
      : `AccountStatement_${day}-${month}-${year} ${hours}_${minutes}_${seconds}.pdf`;

  return {
    filename,
    displayDateStr: `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`,
  };
}
