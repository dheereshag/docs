import { describe, expect, it } from "vitest";
import { createStudioDatabase, resolveStudioDatabasePath } from "@/db";
import { getAllBanks, getBankBySlug } from "@/db/bank/queries";
import { seedBankDatabase } from "@/db/bank/seed";
import { getAllCandidates, getCandidatesWithUsage } from "@/db/candidates/queries";
import { getInvoicesData } from "@/db/invoice/queries";
import { seedInvoiceDatabase } from "@/db/invoice/seed";
import { seedStudioDatabase } from "@/db/seed";
import { getTaxhoaData } from "@/db/taxhoa/queries";
import { seedTaxhoaDatabase } from "@/db/taxhoa/seed";
import {
  bankSchema,
  bankStatementHistorySchema,
  bankTransactionSchema,
} from "@/lib/validators/bank";
import { candidateSchema } from "@/lib/validators/candidate";
import { invoiceSettingsSchema } from "@/lib/validators/invoice";
import { taxhoaSettingsSchema } from "@/lib/validators/taxhoa";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

describe("Unified SQLite + Drizzle Studio DB with Candidate Foreign Keys", () => {
  it("seeds, queries, and links all modules to a shared candidate row", async () => {
    const { sqlite, db } = createStudioDatabase(":memory:");
    sqlite.exec(STUDIO_SCHEMA_SQL);

    const firstSeed = await seedStudioDatabase(db, { fetchFx: false });
    expect(firstSeed).toEqual({ taxhoaSeeded: true, invoiceSeeded: true, bankSeeded: true });

    const secondSeed = await seedStudioDatabase(db, { fetchFx: false });
    expect(secondSeed).toEqual({ taxhoaSeeded: false, invoiceSeeded: false, bankSeeded: false });

    const resetSeed = await seedStudioDatabase(db, { reset: true, fetchFx: false });
    expect(resetSeed).toEqual({ taxhoaSeeded: true, invoiceSeeded: true, bankSeeded: true });

    const allCandidates = getAllCandidates(db);
    expect(allCandidates).toHaveLength(2);
    const cand = allCandidates[0];
    expect(cand?.firstName).toBe("Kaushlendra");
    expect(cand?.middleName).toBe("Pratap");
    expect(cand?.lastName).toBe("Singh");
    expect(cand?.fullName).toBe("Kaushlendra Pratap Singh");

    const idfcCand = allCandidates[1];
    expect(idfcCand?.fullName).toBe("Dheeresh Agarwal");

    const usage = getCandidatesWithUsage(db);
    expect(usage[0]?.usage).toEqual({ taxhoa: 1, invoices: 1, banks: 1 });
    expect(usage[1]?.usage).toEqual({ taxhoa: 0, invoices: 0, banks: 1 });

    const banks = getAllBanks(db);
    expect(banks).toHaveLength(2);
    expect(banks[0]?.candidateId).toBe(cand?.id);
    expect(banks[0]?.candidate.fullName).toBe("Kaushlendra Pratap Singh");

    const idbi = getBankBySlug("idbi", db);
    expect(idbi?.transactions).toHaveLength(16);
    expect(idbi?.statementHistory).toEqual([]);
    const idfc = getBankBySlug("idfc", db);
    expect(idfc?.candidateId).toBe(idfcCand?.id);
    expect(idfc?.customerId).toBe("5226181370");
    expect(idfc?.ifsc).toBe("IDFB0021373");
    expect(idfc?.transactions.length).toBeGreaterThanOrEqual(10);
    expect(getBankBySlug("missing", db)).toBeNull();

    const invoiceData = getInvoicesData(db);
    expect(invoiceData.settings.candidateId).toBe(cand?.id);
    expect(invoiceData.settings.candidate.fullName).toBe("Kaushlendra Pratap Singh");
    expect(invoiceData.settings.buyerCompany).toBe("Amoeba Global FZ LLC");
    expect(invoiceData.settings.prefix).toBe("ONTOP");
    expect(invoiceData.invoices).toHaveLength(6);

    const taxhoa = getTaxhoaData(db);
    expect(taxhoa.candidateId).toBe(cand?.id);
    expect(taxhoa.candidate.fullName).toBe("Kaushlendra Pratap Singh");
    expect(taxhoa.offerDate).toBe("June 05, 2025");
    expect(taxhoa.offerDeadline).toBe("June 08, 2025");
    expect(taxhoa.formattedSalaryInr).toBe("INR 92,000");
    expect(taxhoa.benefits).toHaveLength(4);
    expect(taxhoa.letters).toHaveLength(3);

    sqlite.close();
  });

  it("seeds individual modules independently via ensureDefaultCandidate", async () => {
    const { sqlite, db } = createStudioDatabase(":memory:");
    sqlite.exec(STUDIO_SCHEMA_SQL);

    expect(seedBankDatabase(db).seeded).toBe(true);
    expect((await seedInvoiceDatabase(db, { fetchFx: false })).seeded).toBe(true);
    expect(seedTaxhoaDatabase(db).seeded).toBe(true);
    expect(getAllCandidates(db)).toHaveLength(2);

    sqlite.close();
  });

  it("resolves database paths with or without file: prefix", () => {
    const prevStudio = process.env.STUDIO_DATABASE_URL;
    const prevDb = process.env.DATABASE_URL;

    process.env.STUDIO_DATABASE_URL = "file:./data/custom-studio.db";
    expect(resolveStudioDatabasePath().endsWith("data/custom-studio.db")).toBe(true);

    delete process.env.STUDIO_DATABASE_URL;
    process.env.DATABASE_URL = "./data/fallback-studio.db";
    expect(resolveStudioDatabasePath().endsWith("data/fallback-studio.db")).toBe(true);

    process.env.STUDIO_DATABASE_URL = prevStudio;
    process.env.DATABASE_URL = prevDb;
  });

  it("validates module and candidate payloads with Zod 4 and collapses repeated whitespace", () => {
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
      taxhoaSettingsSchema.safeParse({
        id: 1,
        candidateId: 1,
        offerDate: "June 05, 2025",
        joiningDate: "June 09, 2025",
        relievingDate: "September 30, 2026",
        issueDate: "September 30, 2026",
      }).success,
    ).toBe(true);

    // Chronological date order check: joining < offer, relieving < joining, issue < relieving
    const badJoining = taxhoaSettingsSchema.safeParse({
      id: 1,
      candidateId: 1,
      offerDate: "June 10, 2025",
      joiningDate: "June 05, 2025",
      relievingDate: "September 30, 2026",
      issueDate: "September 30, 2026",
    });
    expect(badJoining.success).toBe(false);
    if (!badJoining.success) {
      expect(badJoining.error.issues[0]?.path).toEqual(["joiningDate"]);
    }

    const badIssue = taxhoaSettingsSchema.safeParse({
      id: 1,
      candidateId: 1,
      offerDate: "June 05, 2025",
      joiningDate: "June 09, 2025",
      relievingDate: "September 30, 2026",
      issueDate: "September 15, 2026",
    });
    expect(badIssue.success).toBe(false);
    if (!badIssue.success) {
      expect(badIssue.error.issues[0]?.path).toEqual(["issueDate"]);
    }
  });
});
