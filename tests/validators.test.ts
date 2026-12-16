import { describe, expect, it } from "vitest";
import {
  bankSchema,
  bankStatementHistorySchema,
  bankTransactionSchema,
} from "@/lib/validators/bank";
import { candidateSchema } from "@/lib/validators/candidate";
import { invoiceSettingsSchema } from "@/lib/validators/invoice";
import { taxhoaSettingsSchema } from "@/lib/validators/taxhoa";

describe("Zod 4 validation schemas", () => {
  it("normalizes whitespace and validates candidate payloads", () => {
    const parsedCand = candidateSchema.safeParse({
      firstName: "  Test   ",
      middleName: "  Mid   Name ",
      lastName: "  User  ",
      role: "  Software   Engineer ",
      addressLine1: "Line   1",
      city: "City",
      state: "State",
      pinCode: "110001",
      taxId: "ABCDE1234F",
      monthlyCompensationInr: 92000,
    });
    expect(parsedCand.success).toBe(true);
    if (parsedCand.success) {
      expect(parsedCand.data.firstName).toBe("Test");
      expect(parsedCand.data.middleName).toBe("Mid Name");
      expect(parsedCand.data.lastName).toBe("User");
      expect(parsedCand.data.role).toBe("Software Engineer");
    }
    expect(candidateSchema.safeParse({ firstName: "", lastName: "User" }).success).toBe(false);
    expect(candidateSchema.safeParse({ firstName: "Test", lastName: "" }).success).toBe(false);
  });

  it("validates bank, transaction, statement history, invoice, and TaxHoa schemas", () => {
    expect(
      bankSchema.safeParse({
        candidateId: 1,
        slug: "hdfc-01",
        displayName: "HDFC Bank",
        footerLabel: "HDFC Bank",
        accountType: "Savings",
        accountNumber: "123456",
        branch: "Main",
        ifsc: "HDFC0001234",
        currency: "INR",
        openingBalance: 100,
        page1ItemCount: 5,
        expectedTxnCount: 0,
        password: "",
        pdfCreator: "Test",
        pdfProducer: "Test",
      }).success,
    ).toBe(true);
    expect(bankSchema.safeParse({ candidateId: 1, slug: "INVALID SLUG" }).success).toBe(false);
    expect(
      bankTransactionSchema.safeParse({
        bankId: 1,
        sortOrder: 1,
        txnDate: "01 Aug 2026",
        details: "Test",
        debit: -5,
        credit: 0,
      }).success,
    ).toBe(false);

    expect(
      bankStatementHistorySchema.safeParse({
        bankId: 1,
        fileName: "AccountStatement.pdf",
        openingBalance: 100,
        totalCredits: 500,
        totalDebits: 100,
        endingBalance: 500,
        transactionCount: 2,
        generatedAt: "12/12/2026, 10:00:00",
      }).success,
    ).toBe(true);
    expect(
      bankStatementHistorySchema.safeParse({
        bankId: 1,
        fileName: "",
        openingBalance: 0,
        totalCredits: -1,
        totalDebits: 0,
        endingBalance: 0,
        transactionCount: 0,
        generatedAt: "",
      }).success,
    ).toBe(false);

    expect(
      invoiceSettingsSchema.safeParse({
        id: 1,
        candidateId: 1,
        slipCount: 6,
        lastMonthYear: 2026,
        lastMonthMonth: 10,
        lastMonthDay: 5,
      }).success,
    ).toBe(true);
    expect(
      invoiceSettingsSchema.safeParse({
        id: 1,
        candidateId: 1,
        slipCount: 30,
        lastMonthYear: 2026,
        lastMonthMonth: 10,
        lastMonthDay: 5,
      }).success,
    ).toBe(false);

    expect(
      taxhoaSettingsSchema.safeParse({
        id: 1,
        candidateId: 1,
        offerReleaseDate: "June 10, 2024",
        offerCompensationInr: 75000,
        joiningDate: "August 20, 2024",
        relievingDate: "May 05, 2025",
        issueDate: "September 30, 2026",
      }).success,
    ).toBe(true);

    const invalidDate = taxhoaSettingsSchema.safeParse({
      id: 1,
      candidateId: 1,
      offerReleaseDate: "not-a-date",
      offerCompensationInr: 75000,
      joiningDate: "June 05, 2025",
      relievingDate: "September 30, 2026",
      issueDate: "September 30, 2026",
    });
    expect(invalidDate.success).toBe(false);
    if (!invalidDate.success) {
      expect(invalidDate.error.issues[0]?.path).toEqual(["offerReleaseDate"]);
    }

    const lowSalary = taxhoaSettingsSchema.safeParse({
      id: 1,
      candidateId: 1,
      offerReleaseDate: "June 05, 2025",
      offerCompensationInr: 500,
      joiningDate: "June 09, 2025",
      relievingDate: "September 30, 2026",
      issueDate: "September 15, 2026",
    });
    expect(lowSalary.success).toBe(false);
    if (!lowSalary.success) {
      expect(lowSalary.error.issues[0]?.path).toEqual(["offerCompensationInr"]);
    }
  });
});
