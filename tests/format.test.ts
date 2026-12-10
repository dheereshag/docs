import { describe, expect, it } from "vitest";
import { computeBankLedger, formatInrCurrency, formatStatementTimestamp } from "@/lib/bank/format";
import {
  formatInrAmount,
  formatRateText,
  formatUsdFromInr,
  generateInvoiceSlipsDraft,
} from "@/lib/invoice/format";
import { formatSalaryInr } from "@/lib/taxhoa/format";

describe("module format and ledger helpers", () => {
  it("computes bank running balances and totals accurately", () => {
    const ledger = computeBankLedger(1000, [
      {
        id: 1,
        bankId: 1,
        sortOrder: 1,
        txnDate: "01 Aug 2026",
        details: "Credit",
        debit: 0,
        credit: 500,
      },
      {
        id: 2,
        bankId: 1,
        sortOrder: 2,
        txnDate: "02 Aug 2026",
        details: "Debit",
        debit: 250.25,
        credit: 0,
      },
    ]);

    expect(ledger.totalCredits).toBe(500);
    expect(ledger.totalDebits).toBe(250.25);
    expect(ledger.endingBalance).toBe(1249.75);
    expect(ledger.transactions[0]?.balance).toBe(1500);
    expect(ledger.transactions[1]?.balance).toBe(1249.75);

    const emptyLedger = computeBankLedger(500, []);
    expect(emptyLedger.endingBalance).toBe(500);
    expect(emptyLedger.totalCredits).toBe(0);
    expect(emptyLedger.totalDebits).toBe(0);
  });

  it("formats INR, salary, and USD currency strings", () => {
    expect(formatInrAmount(92000)).toBe("92,000 INR");
    expect(formatSalaryInr(92000)).toBe("INR 92,000");
    expect(formatInrCurrency(144111.5)).toBe("INR 1,44,111.50");
    expect(formatRateText(82.15)).toBe("1 USD = 82.15000 INR");
    expect(formatUsdFromInr(92000, 92)).toBe("1,000.00 USD");
    expect(formatUsdFromInr(100, 0)).toBe("100.00 USD");
    expect(formatStatementTimestamp(new Date(2026, 9, 10, 8, 5, 3)).filename).toBe(
      "AccountStatement_10-10-2026 08_05_03.pdf",
    );
  });

  it("generates deterministic monthly invoice slips backward from anchor month", () => {
    const slips = generateInvoiceSlipsDraft({
      count: 3,
      endYear: 2026,
      endMonth: 10,
      dueDay: 5,
      prefix: "ONTOP",
      baseInvoiceNumber: 1074823,
      minStep: 35000,
      maxStep: 48000,
      buyer: "Amoeba Global FZ LLC",
      fallbackExchangeRate: 82.15,
      seed: "test-seed",
    });

    expect(slips).toHaveLength(3);
    expect(slips[0]?.dueDateIso).toBe("2026-08-05");
    expect(slips[1]?.dueDateIso).toBe("2026-09-05");
    expect(slips[2]?.dueDateIso).toBe("2026-10-05");
    expect(slips[2]?.invoiceNo).toBe("ONTOP1074823");

    expect(
      generateInvoiceSlipsDraft({
        count: 0,
        endYear: 2026,
        endMonth: 10,
        dueDay: 5,
        prefix: "ONTOP",
        baseInvoiceNumber: 1074823,
        minStep: 35000,
        maxStep: 48000,
        buyer: "Amoeba Global FZ LLC",
        fallbackExchangeRate: 82.15,
      }),
    ).toEqual([]);

    const clamped = generateInvoiceSlipsDraft({
      count: 3,
      endYear: 2026,
      endMonth: 4,
      dueDay: 31,
      prefix: "ONTOP",
      baseInvoiceNumber: 1074823,
      minStep: 35000,
      maxStep: 48000,
      buyer: "Amoeba Global FZ LLC",
      fallbackExchangeRate: 82.15,
      seed: "clamp-test",
    });
    expect(clamped.map((s) => s.dueDateIso)).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(clamped.map((s) => s.dueDate)).toEqual(["28/02/2026", "31/03/2026", "30/04/2026"]);
  });
});
