import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import {
  deleteBankAction,
  deleteBankTransactionAction,
  generateRandomBankTransactionsAction,
  prepareBankStatementExportAction,
  recordBankStatementHistoryAction,
  syncBankSalaryAction,
  upsertBankAction,
  upsertBankTransactionAction,
} from "@/app/actions/bank";
import { deleteCandidateAction, upsertCandidateAction } from "@/app/actions/candidate";
import { syncInvoiceFxRatesAction, updateInvoiceSettingsAction } from "@/app/actions/invoice";
import { updateTaxhoaSettingsAction } from "@/app/actions/taxhoa";
import { createStudioDatabase } from "@/db";
import { getAllBanks, getBankBySlug } from "@/db/bank/queries";
import { getAllCandidates } from "@/db/candidates/queries";
import { getInvoicesData } from "@/db/invoice/queries";
import { seedStudioDatabase } from "@/db/seed";
import { getTaxhoaData } from "@/db/taxhoa/queries";
import { INVOICE_FIXED } from "@/lib/invoice/constants";

describe("Server Actions end-to-end against unified SQLite DB", () => {
  let tmpDir = "";

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-actions-test-"));
    process.env.STUDIO_DATABASE_URL = `file:${path.join(tmpDir, "studio.db")}`;

    const init = createStudioDatabase();
    init.sqlite.exec(STUDIO_SCHEMA_SQL);
    await seedStudioDatabase(init.db, { fetchFx: false });
    init.sqlite.close();
  });

  afterAll(() => {
    vi.restoreAllMocks();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("creates, updates, enforces FKs on, and deletes candidates across all modules", async () => {
    const [primary] = getAllCandidates();
    expect(primary).toBeDefined();

    // Deleting a candidate referenced by modules must fail cleanly
    const blockedDelete = await deleteCandidateAction(primary.id);
    expect(blockedDelete.ok).toBe(false);

    // Updating the shared candidate propagates derived fullName to TaxHoa, Invoices, and Banks
    const updatedPrimary = await upsertCandidateAction({
      ...primary,
      firstName: "Jane",
      middleName: "",
      lastName: "Candidate",
      monthlyCompensationInr: 120000,
    });
    expect(updatedPrimary.ok).toBe(true);

    expect(getTaxhoaData().candidate.fullName).toBe("Jane Candidate");
    expect(getTaxhoaData().formattedSalaryInr).toBe("INR 1,20,000");
    expect(getInvoicesData().settings.candidate.fullName).toBe("Jane Candidate");
    expect(getBankBySlug("idbi")?.candidate.fullName).toBe("Jane Candidate");

    // Creating and deleting an unreferenced candidate succeeds
    const created = await upsertCandidateAction({
      firstName: "Temporary",
      middleName: "Mid",
      lastName: "Person",
      role: "Designer",
      addressLine1: "42 Park Street",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560001",
      taxId: "ABCDE9999K",
      monthlyCompensationInr: 85000,
    });
    expect(created.ok).toBe(true);
    const createdId = created.ok ? created.candidate?.id : undefined;
    expect(createdId).toBeTypeOf("number");
    if (created.ok) {
      expect(created.candidate?.fullName).toBe("Temporary Mid Person");
    }

    if (createdId) {
      // Duplicate PAN / Tax ID must return a friendly unique error
      const dupTaxId = await upsertCandidateAction({
        firstName: "Duplicate",
        middleName: "",
        lastName: "Person",
        role: "Engineer",
        addressLine1: "42 Park Street",
        city: "Bengaluru",
        state: "Karnataka",
        pinCode: "560001",
        taxId: "ABCDE9999K",
        monthlyCompensationInr: 70000,
      });
      expect(dupTaxId.ok).toBe(false);

      const deleted = await deleteCandidateAction(createdId);
      expect(deleted).toEqual({ ok: true });
    }
  });

  it("validates, creates, updates, and deletes banks and transactions", async () => {
    const [primary] = getAllCandidates();
    const invalid = await upsertBankAction({ slug: "BAD SLUG" });
    expect(invalid.ok).toBe(false);

    const dup = await upsertBankAction({
      candidateId: primary.id,
      slug: "idbi",
      displayName: "Duplicate",
      footerLabel: "Duplicate",
      accountType: "Savings",
      accountNumber: "123",
      branch: "Main",
      ifsc: "IDIB0001",
      currency: "INR",
      openingBalance: 0,
      page1ItemCount: 5,
      expectedTxnCount: 0,
      password: "",
      pdfCreator: "Test",
      pdfProducer: "Test",
    });
    expect(dup).toEqual({
      ok: false,
      error: 'A bank with slug "idbi" already exists.',
    });

    const created = await upsertBankAction({
      candidateId: primary.id,
      slug: "hdfc",
      displayName: "HDFC Bank",
      footerLabel: "HDFC Bank",
      accountType: "Savings",
      accountNumber: "50100999",
      branch: "Koramangala",
      ifsc: "HDFC0001234",
      currency: "INR",
      openingBalance: 5000,
      page1ItemCount: 8,
      expectedTxnCount: 0,
      password: "",
      pdfCreator: "HDFC",
      pdfProducer: "jsPDF",
    });
    expect(created).toEqual({ ok: true, slug: "hdfc" });

    const hdfc = getBankBySlug("hdfc");
    expect(hdfc?.candidateId).toBe(primary.id);

    const badTxn = await upsertBankTransactionAction(
      {
        bankId: hdfc?.id ?? 0,
        sortOrder: 1,
        txnDate: "01 Nov 2026",
        details: "Test",
        debit: -10,
        credit: 0,
      },
      "hdfc",
    );
    expect(badTxn.ok).toBe(false);

    const goodTxn = await upsertBankTransactionAction(
      {
        bankId: hdfc?.id ?? 0,
        sortOrder: 1,
        txnDate: "01 Nov 2026",
        details: "Salary",
        debit: 0,
        credit: 1000,
      },
      "hdfc",
    );
    expect(goodTxn).toEqual({ ok: true });

    const hdfcWithTxn = getBankBySlug("hdfc");
    expect(hdfcWithTxn?.transactions).toHaveLength(1);

    const delTxn = await deleteBankTransactionAction(hdfcWithTxn?.transactions[0]?.id ?? 0, "hdfc");
    expect(delTxn).toEqual({ ok: true });
    expect(getBankBySlug("hdfc")?.transactions).toHaveLength(0);

    const delBank = await deleteBankAction(hdfc?.id ?? 0);
    expect(delBank).toEqual({ ok: true });
    expect(getAllBanks().some((b) => b.slug === "hdfc")).toBe(false);
  });

  it("validates and persists invoice settings, DB-derived base invoice regeneration, and FX sync", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(JSON.stringify({ rates: { INR: 84.12345 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );

    const initial = getInvoicesData();
    const prevLastInvoiceNum = Number(
      initial.invoices[initial.invoices.length - 1]?.invoiceNo.replace(INVOICE_FIXED.prefix, ""),
    );

    const invalidCount = await updateInvoiceSettingsAction({
      ...initial.settings,
      slipCount: 0,
    });
    expect(invalidCount.ok).toBe(false);

    const badFk = await updateInvoiceSettingsAction({
      ...initial.settings,
      candidateId: 999999,
    });
    expect(badFk.ok).toBe(false);

    const updated = await updateInvoiceSettingsAction(
      {
        ...initial.settings,
        slipCount: 3,
        lastMonthYear: 2026,
        lastMonthMonth: 4,
        lastMonthDay: 31,
      },
      true,
    );
    expect(updated).toEqual({ ok: true });

    const after = getInvoicesData();
    expect(after.invoices).toHaveLength(3);
    expect(after.invoices.map((s) => s.dueDateIso)).toEqual([
      "2026-02-28",
      "2026-03-31",
      "2026-04-30",
    ]);
    expect(after.invoices.every((s) => s.buyer === "Amoeba Global FZ LLC")).toBe(true);
    expect(after.invoices.every((s) => s.exchangeRate === 84.12345)).toBe(true);

    const newLastInvoiceNum = Number(
      after.invoices[after.invoices.length - 1]?.invoiceNo.replace(INVOICE_FIXED.prefix, ""),
    );
    expect(newLastInvoiceNum).toBeGreaterThan(prevLastInvoiceNum);

    const synced = await syncInvoiceFxRatesAction();
    expect(synced).toEqual({ ok: true, updatedCount: 3 });

    // Bank statement salary sync & statement history persistence
    const idbi = getBankBySlug("idbi");
    expect(idbi).not.toBeNull();
    if (idbi) {
      const initialCount = idbi.transactions.length;
      const syncFirst = await syncBankSalaryAction(idbi.id, "idbi");
      expect(syncFirst.ok).toBe(true);
      if (syncFirst.ok) {
        expect(syncFirst.totalInvoices).toBeGreaterThanOrEqual(6);
        expect(syncFirst.insertedCount).toBeGreaterThan(0);
      }

      const idbiAfterSync = getBankBySlug("idbi");
      expect(idbiAfterSync?.transactions.length).toBeGreaterThan(initialCount);

      // Repeating salary sync is idempotent
      const syncSecond = await syncBankSalaryAction(idbi.id, "idbi");
      expect(syncSecond).toMatchObject({ ok: true, linkedCount: 0, insertedCount: 0 });

      const prepared = await prepareBankStatementExportAction(idbi.id, "idbi");
      expect(prepared.ok).toBe(true);

      const recorded = await recordBankStatementHistoryAction(
        {
          bankId: idbi.id,
          fileName: "AccountStatement_12-12-2026 10_00_00.pdf",
          openingBalance: idbi.openingBalance,
          totalCredits: 360000,
          totalDebits: 100000,
          endingBalance: idbi.openingBalance + 260000,
          transactionCount: idbiAfterSync?.transactions.length ?? initialCount,
          generatedAt: "12/12/2026, 10:00:00",
        },
        "idbi",
      );
      expect(recorded.ok).toBe(true);
      const bankWithHistory = getBankBySlug("idbi");
      expect(bankWithHistory?.statementHistory).toHaveLength(1);
      expect(bankWithHistory?.statementHistory[0]?.fileName).toBe(
        "AccountStatement_12-12-2026 10_00_00.pdf",
      );
    }

    const idfc = getBankBySlug("idfc");
    expect(idfc).not.toBeNull();
    if (idfc) {
      const salaryBefore = idfc.transactions.filter((t) =>
        /ontop|inwremit/i.test(t.details),
      ).length;
      expect(salaryBefore).toBe(2);

      const rnd = await generateRandomBankTransactionsAction(idfc.id, "idfc");
      expect(rnd.ok).toBe(true);
      if (rnd.ok) {
        expect(rnd.insertedCount).toBeGreaterThan(0);
      }

      const idfcAfter = getBankBySlug("idfc");
      const salaryAfter = idfcAfter?.transactions.filter((t) =>
        /ontop|inwremit/i.test(t.details),
      ).length;
      expect(salaryAfter).toBe(salaryBefore);
    }

    fetchSpy.mockRestore();
  });

  it("validates chronological dates and derives 3-day offer deadline in TaxHoa settings", async () => {
    const initial = getTaxhoaData();

    const missingDate = await updateTaxhoaSettingsAction({
      ...initial,
      joiningDate: "  ",
    });
    expect(missingDate.ok).toBe(false);

    const outOfOrder = await updateTaxhoaSettingsAction({
      ...initial,
      offerDate: "August 01, 2025",
      joiningDate: "July 01, 2025",
    });
    expect(outOfOrder.ok).toBe(false);

    const badFk = await updateTaxhoaSettingsAction({
      ...initial,
      candidateId: 999999,
    });
    expect(badFk.ok).toBe(false);

    const saved = await updateTaxhoaSettingsAction({
      ...initial,
      offerDate: "June 10, 2025",
      joiningDate: "July 01, 2025",
    });
    expect(saved).toEqual({ ok: true });

    const after = getTaxhoaData();
    expect(after.joiningDate).toBe("July 01, 2025");
    expect(after.offerDeadline).toBe("June 13, 2025");
    // Fixed letterhead content is not stored per record
    expect(after.companyShort).toBe(initial.companyShort);
  });
});
