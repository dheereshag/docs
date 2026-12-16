import { afterEach, describe, expect, it, vi } from "vitest";
import {
  collapseMultilineWhitespace,
  collapseWhitespace,
  deriveCandidateFullName,
  formatCandidateMultilineAddress,
} from "@/lib/candidates/format";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import {
  computeNextBaseInvoiceNumber,
  fetchHistoricalExchangeRate,
  formatInrAmount,
  formatInvoicePdfInrAmount,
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

describe("candidate, TaxHoa, and invoice formatters", () => {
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
    expect(
      formatCandidateMultilineAddress({
        addressLine1: "Line 1",
        addressLine2: "Line 2",
        city: "Agra",
        state: "UP",
        pinCode: "282010",
      }),
    ).toBe("Line 1,\nLine 2,\nAgra,\nUP - 282010");
    expect(
      formatCandidateMultilineAddress(
        {
          addressLine1: "Line 1",
          addressLine2: "Line 2",
          city: "Agra",
          state: "UP",
          pinCode: "282010",
        },
        { includeCity: false },
      ),
    ).toBe("Line 1,\nLine 2,\nUP - 282010");
  });

  it("parses, formats, and derives 3-day offer deadline for TaxHoa dates", () => {
    const parsed = parseTaxhoaDate("June 05, 2025");
    expect(parsed).toBeInstanceOf(Date);
    if (parsed) {
      expect(formatTaxhoaDate(parsed)).toBe("June 05, 2025");
    }
    expect(parseTaxhoaDate("not-a-date")).toBeUndefined();
    expect(parseTaxhoaDate(undefined)).toBeUndefined();
    expect(parseTaxhoaDate(null)).toBeUndefined();
    expect(deriveOfferDeadline("June 05, 2025")).toBe("June 08, 2025");
    expect(deriveOfferDeadline("June 29, 2025")).toBe("July 02, 2025");
    expect(deriveOfferDeadline(undefined)).toBe("");
  });

  it("computes next base invoice number and smart 5th anchor defaults", () => {
    expect(computeNextBaseInvoiceNumber(null)).toBe(INVOICE_FIXED.defaultBaseInvoiceNumber);
    expect(computeNextBaseInvoiceNumber("ONTOP1074823", () => 0)).toBe(
      1074823 + INVOICE_FIXED.minStep,
    );
    expect(computeNextBaseInvoiceNumber("ONTOP1074823", () => 0.99999)).toBe(
      1074823 + INVOICE_FIXED.maxStep,
    );

    expect(getDefaultAnchorDate(new Date(2026, 11, 12))).toEqual({ year: 2026, month: 12, day: 5 });
    expect(getDefaultAnchorDate(new Date(2026, 11, 5))).toEqual({ year: 2026, month: 12, day: 5 });
    expect(getDefaultAnchorDate(new Date(2026, 11, 4))).toEqual({ year: 2026, month: 11, day: 5 });
    expect(getDefaultAnchorDate(new Date(2026, 0, 2))).toEqual({ year: 2025, month: 12, day: 5 });
  });

  it("formats INR, salary, and USD currency strings", () => {
    expect(formatInrAmount(92000)).toBe("92,000 INR");
    expect(formatInvoicePdfInrAmount(120000)).toBe("120,000.00 INR");
    expect(formatInvoicePdfInrAmount(280000)).toBe("280,000.00 INR");
    expect(formatSalaryInr(92000)).toBe("INR 92,000");
    expect(formatRateText(82.15)).toBe("1 USD = 82.150000 INR");
    expect(formatRateText(84.12345678)).toBe("1 USD = 84.123457 INR");
    expect(formatUsdFromInr(92000, 92)).toBe("1,000.00 USD");
    expect(formatUsdFromInr(100, 0)).toBe("100.00 USD");
  });

  it("generates invoice slips with sequential due dates and clamped dates", () => {
    const slips = generateInvoiceSlipsDraft({
      count: 3,
      endYear: 2026,
      endMonth: 10,
      dueDay: 5,
      monthlyAmountInr: 92000,
      seed: "test-seed",
    });

    expect(slips).toHaveLength(3);
    expect(slips[0]?.dueDate).toBe("05/08/2026");
    expect(slips[0]?.dueDateIso).toBe("2026-08-05");
    expect(slips[1]?.dueDate).toBe("05/09/2026");
    expect(slips[1]?.dueDateIso).toBe("2026-09-05");
    expect(slips[2]?.dueDate).toBe("05/10/2026");
    expect(slips[2]?.dueDateIso).toBe("2026-10-05");
    expect(slips[2]?.invoiceNo).toBe("ONTOP1074823");
    expect(slips[0]?.buyer).toBe("Amoeba Global FZ LLC");
    expect(slips[0]?.amountInr).toBe(92000);
    expect(slips[0]?.amountUsd).toBeGreaterThan(0);

    expect(generateInvoiceSlipsDraft({ count: 0, endYear: 2026, endMonth: 10, dueDay: 5 })).toEqual(
      [],
    );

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

  it("chains historical FX APIs and throws cleanly when all providers fail", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new Error("jsDelivr down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ usd: { inr: 83.912345 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    await expect(fetchHistoricalExchangeRate("2026-10-05")).resolves.toBe(83.912345);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      "cdn.jsdelivr.net/npm/@fawazahmed0/currency-api",
    );
    expect(fetchMock.mock.calls[1]?.[0]).toContain("currency-api.pages.dev");

    fetchMock.mockReset();
    fetchMock
      .mockRejectedValueOnce(new Error("jsDelivr down"))
      .mockRejectedValueOnce(new Error("Pages down"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ rates: { INR: 84.12 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    await expect(fetchHistoricalExchangeRate("2026-10-05")).resolves.toBe(84.12);
    expect(fetchMock.mock.calls[2]?.[0]).toContain("api.frankfurter.dev");

    fetchMock.mockReset();
    fetchMock
      .mockRejectedValueOnce(new Error("jsDelivr down"))
      .mockResolvedValueOnce(new Response("Not Found", { status: 404 }))
      .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }));

    await expect(fetchHistoricalExchangeRate("2026-10-05")).rejects.toThrow(
      "Unable to fetch USD/INR exchange rate for 2026-10-05",
    );
  });
});
