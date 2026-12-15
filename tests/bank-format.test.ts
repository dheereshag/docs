import { describe, expect, it } from "vitest";
import {
  buildOntopSalaryDetails,
  computeBankLedger,
  deriveStatementPeriod,
  filterBankLedgerForPeriod,
  formatIdfcAmount,
  formatIdfcTxnDate,
  formatInrCurrency,
  formatStatementTimestamp,
  parseBankTxnDate,
  resolveStatementPeriodRange,
  toBankTxnDateFromInvoiceDate,
} from "@/lib/bank/format";
import { IDFC_CREDIT_TEMPLATES, IDFC_DEBIT_TEMPLATES } from "@/lib/bank/random-templates";
import { generateRandomBankTransactions } from "@/lib/bank/random-transactions";

describe("bank ledger, IDFC formatters, and period filtering", () => {
  it("computes running balances, salary narration, and IDFC display formats", () => {
    expect(toBankTxnDateFromInvoiceDate("03/12/2026")).toBe("03 Dec 2026");
    expect(parseBankTxnDate("03 Dec 2026")?.getMonth()).toBe(11);
    expect(buildOntopSalaryDetails("ONTOP1074823")).toContain("ONTOP HOLDINGS INC-");
    expect(buildOntopSalaryDetails("ONTOP1159327", "idfc")).toContain(
      "NEFT/INWREMIT/G0822330159327/ONTOP HOLDINGS INC/TRANGLO",
    );
    expect(formatIdfcTxnDate("05 Nov 2026")).toBe("05-Nov-2026");
    expect(formatIdfcAmount(280000)).toBe("2,80,000.00");
    expect(formatInrCurrency(144111.5)).toBe("INR 1,44,111.50");
    expect(
      deriveStatementPeriod(
        [{ txnDate: "05 Nov 2026" }, { txnDate: "15 Dec 2026" }],
        new Date(2026, 11, 15),
      ),
    ).toBe("2026-11-01 TO 2026-12-15");

    const ledger = computeBankLedger(1000, [
      {
        id: 1,
        bankId: 1,
        invoiceId: null,
        sortOrder: 1,
        txnDate: "01 Aug 2026",
        details: "Credit",
        debit: 0,
        credit: 500,
      },
      {
        id: 2,
        bankId: 1,
        invoiceId: null,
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

    const emptyLedger = computeBankLedger(500, []);
    expect(emptyLedger.endingBalance).toBe(500);
  });

  it("formats statement timestamps and filters periods with rolling opening balance", () => {
    expect(formatStatementTimestamp(new Date(2026, 9, 10, 8, 5, 3)).filename).toBe(
      "AccountStatement_10-10-2026 08_05_03.pdf",
    );
    expect(
      formatStatementTimestamp(new Date(2026, 11, 15, 12, 6, 7, 314), {
        slug: "idfc",
        accountNumber: "10294418507",
      }).filename,
    ).toBe("IDFCFIRSTBankstatement_10294418507_120607314.pdf");

    const oneMonthRange = resolveStatementPeriodRange("last-1m", undefined, new Date(2026, 11, 15));
    expect(oneMonthRange).toEqual({ fromIso: "2026-11-15", toIso: "2026-12-15" });

    const filtered = filterBankLedgerForPeriod(
      1000,
      [
        {
          id: 1,
          bankId: 2,
          invoiceId: 1,
          sortOrder: 1,
          txnDate: "05 Nov 2026",
          details: "Salary",
          debit: 0,
          credit: 5000,
        },
        {
          id: 2,
          bankId: 2,
          invoiceId: null,
          sortOrder: 2,
          txnDate: "20 Nov 2026",
          details: "UPI",
          debit: 400,
          credit: 0,
        },
      ],
      oneMonthRange,
    );
    expect(filtered.openingBalance).toBe(6000);
    expect(filtered.transactions).toHaveLength(1);
    expect(filtered.ledger.endingBalance).toBe(5600);
    expect(filtered.statementPeriodLabel).toBe("2026-11-15 TO 2026-12-15");
  });

  it("generates random UPI transactions additively only for uncovered months", () => {
    const randomTxns = generateRandomBankTransactions({
      bankSlug: "idfc",
      openingBalance: 42822,
      invoiceDates: ["05/11/2026", "05/12/2026"],
      existingTransactions: [
        { txnDate: "03 Nov 2026", debit: 0, credit: 280000, isSalary: true },
        { txnDate: "10 Nov 2026", debit: 500, credit: 0, isSalary: false },
      ],
      periodRange: { fromIso: "2026-11-01", toIso: "2026-12-15" },
      accountOpeningDate: "2026-07-18",
      seed: "unit-idfc",
      today: new Date(2026, 11, 15),
    });

    expect(randomTxns.length).toBeGreaterThanOrEqual(4);
    expect(randomTxns.every((t) => t.details.startsWith("UPI/"))).toBe(true);
    expect(randomTxns.every((t) => !/\s+\//.test(t.details))).toBe(true);
    // November already had a non-salary transaction, so only December receives generated rows
    expect(randomTxns.every((t) => t.txnDate.endsWith("Dec 2026"))).toBe(true);

    for (const tpl of [...IDFC_DEBIT_TEMPLATES, ...IDFC_CREDIT_TEMPLATES]) {
      expect(/\s+\//.test(tpl.party)).toBe(false);
    }
  });
});
