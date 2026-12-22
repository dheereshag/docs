import { describe, expect, it } from "vitest";
import { createStudioDatabase, resolveStudioDatabasePath } from "@/db";
import { getAllBanks, getBankBySlug } from "@/db/bank/queries";
import { INITIAL_TRANSACTIONS } from "@/db/bank/seed-data";
import { seedBankDatabase } from "@/db/bank/seed";
import { getAllCandidates, getCandidatesWithUsage } from "@/db/candidates/queries";
import { getInvoicesData } from "@/db/invoice/queries";
import { seedInvoiceDatabase } from "@/db/invoice/seed";
import { seedStudioDatabase } from "@/db/seed";
import { getTaxhoaData } from "@/db/taxhoa/queries";
import { seedTaxhoaDatabase } from "@/db/taxhoa/seed";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

describe("Unified SQLite + Drizzle Studio DB with Candidate Foreign Keys", () => {
  it("seeds, queries, and links all modules to shared candidate rows", async () => {
    const { sqlite, db } = createStudioDatabase(":memory:");
    sqlite.exec(STUDIO_SCHEMA_SQL);

    expect(await seedStudioDatabase(db, { fetchFx: false })).toEqual({
      taxhoaSeeded: true,
      invoiceSeeded: true,
      bankSeeded: true,
      attentiveSeeded: true,
    });
    expect(await seedStudioDatabase(db, { fetchFx: false })).toEqual({
      taxhoaSeeded: false,
      invoiceSeeded: false,
      bankSeeded: false,
      attentiveSeeded: false,
    });
    expect(await seedStudioDatabase(db, { reset: true, fetchFx: false })).toEqual({
      taxhoaSeeded: true,
      invoiceSeeded: true,
      bankSeeded: true,
      attentiveSeeded: true,
    });

    const allCandidates = getAllCandidates(db);
    expect(allCandidates).toHaveLength(2);
    const cand = allCandidates[0];
    expect(cand?.fullName).toBe("Kaushlendra Pratap Singh");

    const idfcCand = allCandidates[1];
    expect(idfcCand?.fullName).toBe("Dheeresh Agarwal");

    const usage = getCandidatesWithUsage(db);
    expect(usage[0]?.usage).toEqual({ taxhoa: 1, invoices: 1, banks: 1 });
    expect(usage[1]?.usage).toEqual({ taxhoa: 0, invoices: 0, banks: 1 });

    const banks = getAllBanks(db);
    expect(banks).toHaveLength(2);
    expect(banks[0]?.candidateId).toBe(cand?.id);

    const idbi = getBankBySlug("idbi", db);
    expect(idbi?.transactions).toHaveLength(INITIAL_TRANSACTIONS.length);
    expect(idbi?.statementHistory).toEqual([]);

    const idfc = getBankBySlug("idfc", db);
    expect(idfc?.candidateId).toBe(idfcCand?.id);
    expect(idfc?.customerId).toBe("5226181370");
    expect(idfc?.ifsc).toBe("IDFB0021373");
    expect(idfc?.transactions.length).toBeGreaterThanOrEqual(10);
    expect(getBankBySlug("missing", db)).toBeNull();

    const invoiceData = getInvoicesData(db);
    expect(invoiceData.settings.candidateId).toBe(cand?.id);
    expect(invoiceData.settings.buyerCompany).toBe("Amoeba Global FZ LLC");
    expect(invoiceData.settings.prefix).toBe("ONTOP");
    expect(invoiceData.invoices).toHaveLength(6);

    const taxhoa = getTaxhoaData(db);
    expect(taxhoa.candidateId).toBe(cand?.id);
    expect(taxhoa.isUnpaidIntern).toBe(false);
    expect(taxhoa.offerReleaseDate).toBe("June 05, 2025");
    expect(taxhoa.offerDeadline).toBe("June 08, 2025");
    expect(taxhoa.issueDate).toBe("October 05, 2026");
    expect(taxhoa.formattedSalaryInr).toBe("INR 92,000");
    expect(taxhoa.benefits).toHaveLength(4);
    expect(taxhoa.internshipBenefits).toHaveLength(4);
    expect(taxhoa.letters).toHaveLength(3);
    expect(taxhoa.hikes).toEqual([]);

    expect(await seedStudioDatabase(db, { resetTransactions: true, fetchFx: false })).toMatchObject(
      {
        taxhoaSeeded: false,
        invoiceSeeded: false,
        bankSeeded: false,
        transactionsReset: true,
      },
    );
    const resetIdbi = getBankBySlug("idbi", db);
    const resetIdfc = getBankBySlug("idfc", db);
    expect(resetIdbi?.transactions.some((t) => /santosh/i.test(t.details))).toBe(false);
    expect(resetIdfc?.transactions.some((t) => /santosh/i.test(t.details))).toBe(false);
    expect(resetIdbi?.transactions.some((t) => /airtel/i.test(t.details))).toBe(false);
    expect(resetIdfc?.transactions.some((t) => /airtel/i.test(t.details))).toBe(false);
    expect(resetIdbi?.transactions.some((t) => /manorma/i.test(t.details))).toBe(true);
    expect(resetIdfc?.transactions.some((t) => /manorma/i.test(t.details))).toBe(true);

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
});
