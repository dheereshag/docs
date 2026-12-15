import { afterEach, describe, expect, it, vi } from "vitest";
import { parse, differenceInCalendarDays } from "date-fns";
import {
  buildOntopSalaryDetails,
  computeBankLedger,
  deriveStatementPeriod,
  formatIdfcAmount,
  formatIdfcTxnDate,
  formatInrCurrency,
  formatStatementTimestamp,
  parseBankTxnDate,
  toBankTxnDateFromPaymentDate,
} from "@/lib/bank/format";
import { generateRandomBankTransactions } from "@/lib/bank/random-transactions";
import {
  collapseMultilineWhitespace,
  collapseWhitespace,
  deriveCandidateFullName,
} from "@/lib/candidates/format";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import {
  computeNextBaseInvoiceNumber,
  fetchHistoricalExchangeRate,
  formatInrAmount,
  formatRateText,
  formatUsdFromInr,
  generateInvoiceSlipsDraft,
  getDefaultAnchorDate,
} from "@/lib/invoice/format";
import {
  deriveOfferDeadline,
  formatSalaryInr,
  formatTaxhoaDate,
  parseTaxhoaDate,
} from "@/lib/taxhoa/format";

describe("module format and ledger helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("derives fullName and collapses repeated whitespace cleanly", () => {
    expect(collapseWhitespace("  Kaushlendra   Pratap   Singh  ")).toBe("Kaushlendra Pratap Singh");
    expect(collapseMultilineWhitespace("  UPI /  123  \n\n  Ref   456  ")).toBe(
      "UPI / 123\nRef 456",
    );
    expect(
      deriveCandidateFullName({
        firstName: "Kaushlendra",
        middleName: "Pratap",
        lastName: "Singh",
      }),
    ).toBe("Kaushlendra Pratap Singh");
    expect(
      deriveCandidateFullName({
        firstName: "Jane",
        middleName: "",
        lastName: "Doe",
      }),
    ).toBe("Jane Doe");
  });

  it("parses, formats, and derives 3-day offer deadline for TaxHoa dates", () => {
    const parsed = parseTaxhoaDate("June 05, 2025");
    expect(parsed).toBeInstanceOf(Date);
    if (parsed) {
      expect(formatTaxhoaDate(parsed)).toBe("June 05, 2025");
    }
    expect(parseTaxhoaDate("not-a-date")).toBeUndefined();
    expect(deriveOfferDeadline("June 05, 2025")).toBe("June 08, 2025");
    expect(deriveOfferDeadline("June 29, 2025")).toBe("July 02, 2025");
  });

  it("computes next base invoice number from latest DB invoice plus random step", () => {
    expect(computeNextBaseInvoiceNumber(null)).toBe(INVOICE_FIXED.defaultBaseInvoiceNumber);
    expect(computeNextBaseInvoiceNumber("ONTOP1074823", () => 0)).toBe(
      1074823 + INVOICE_FIXED.minStep,
    );
    expect(computeNextBaseInvoiceNumber("ONTOP1074823", () => 0.99999)).toBe(
      1074823 + INVOICE_FIXED.maxStep,
    );

    expect(getDefaultAnchorDate(new Date(2026, 11, 12))).toEqual({
      year: 2026,
      month: 12,
      day: 5,
    });
    expect(getDefaultAnchorDate(new Date(2026, 11, 5))).toEqual({
      year: 2026,
      month: 12,
      day: 5,
    });
    expect(getDefaultAnchorDate(new Date(2026, 11, 4))).toEqual({
      year: 2026,
      month: 11,
      day: 5,
    });
    expect(getDefaultAnchorDate(new Date(2026, 0, 2))).toEqual({
      year: 2025,
      month: 12,
      day: 5,
    });
  });

  it("computes bank running balances, salary dates, and Ontop narration accurately", () => {
    expect(toBankTxnDateFromPaymentDate("03/12/2026")).toBe("03 Dec 2026");
    expect(parseBankTxnDate("03 Dec 2026")?.getMonth()).toBe(11);
    expect(buildOntopSalaryDetails("ONTOP1074823")).toContain("ONTOP HOLDINGS INC-");
    expect(buildOntopSalaryDetails("ONTOP1159327", "idfc")).toContain(
      "NEFT/INWREMIT/G0822330159327/ONTOP HOLDINGS INC/TRANGLO",
    );
    expect(formatIdfcTxnDate("05 Nov 2026")).toBe("05-Nov-2026");
    expect(formatIdfcAmount(280000)).toBe("2,80,000.00");
    expect(
      deriveStatementPeriod(
        [{ txnDate: "05 Nov 2026" }, { txnDate: "15 Dec 2026" }],
        new Date(2026, 11, 15),
      ),
    ).toBe("2026-11-01 TO 2026-12-15");

    const randomTxns = generateRandomBankTransactions({
      bankSlug: "idfc",
      openingBalance: 42822,
      invoiceDates: ["05/11/2026", "05/12/2026"],
      existingSalaryTxns: [{ txnDate: "03 Nov 2026", credit: 280000 }],
      seed: "unit-idfc",
      today: new Date(2026, 11, 15),
    });
    expect(randomTxns.length).toBeGreaterThanOrEqual(8);
    expect(randomTxns.every((t) => t.details.startsWith("UPI/"))).toBe(true);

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
      monthlyAmountInr: 92000,
      seed: "test-seed",
    });

    expect(slips).toHaveLength(3);
    expect(slips[0]?.dueDateIso).toBe("2026-08-05");
    expect(slips[1]?.dueDateIso).toBe("2026-09-05");
    expect(slips[2]?.dueDateIso).toBe("2026-10-05");
    expect(slips[2]?.invoiceNo).toBe("ONTOP1074823");
    expect(slips[0]?.buyer).toBe("Amoeba Global FZ LLC");
    expect(slips[0]?.amountInr).toBe(92000);
    expect(slips[0]?.amountUsd).toBeGreaterThan(0);

    for (const slip of slips) {
      const due = parse(slip.dueDate, "dd/MM/yyyy", new Date());
      const paid = parse(slip.paymentDate, "dd/MM/yyyy", new Date());
      const diff = differenceInCalendarDays(due, paid);
      expect(diff).toBeGreaterThanOrEqual(1);
      expect(diff).toBeLessThanOrEqual(4);
    }

    expect(
      generateInvoiceSlipsDraft({
        count: 0,
        endYear: 2026,
        endMonth: 10,
        dueDay: 5,
      }),
    ).toEqual([]);

    const clamped = generateInvoiceSlipsDraft({
      count: 3,
      endYear: 2026,
      endMonth: 4,
      dueDay: 31,
      seed: "clamp-test",
    });
    expect(clamped.map((s) => s.dueDateIso)).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(clamped.map((s) => s.dueDate)).toEqual(["28/02/2026", "31/03/2026", "30/04/2026"]);
  });

  it("chains historical FX APIs (Frankfurter -> Fawazahmed0 jsDelivr -> Cloudflare Pages) and fails if all fail", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("Frankfurter down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ usd: { inr: 83.91 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    await expect(fetchHistoricalExchangeRate("2026-10-05")).resolves.toBe(83.91);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("api.frankfurter.dev");
    expect(fetchMock.mock.calls[1]?.[0]).toContain(
      "cdn.jsdelivr.net/npm/@fawazahmed0/currency-api",
    );

    fetchMock.mockReset();
    fetchMock
      .mockRejectedValueOnce(new Error("Frankfurter down"))
      .mockResolvedValueOnce(new Response("Not Found", { status: 404 }))
      .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));

    await expect(fetchHistoricalExchangeRate("2026-10-05")).rejects.toThrow(
      "Unable to fetch USD/INR exchange rate for 2026-10-05",
    );
  });
});
