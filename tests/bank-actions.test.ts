import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { deleteBankAction, upsertBankAction } from "@/app/actions/bank";
import {
  deleteBankTransactionAction,
  prepareBankStatementExportAction,
  recordBankStatementHistoryAction,
  syncBankSalaryAction,
  upsertBankTransactionAction,
} from "@/app/actions/bank-transactions";
import { createStudioDatabase } from "@/db";
import { getAllBanks, getBankBySlug } from "@/db/bank/queries";
import { getAllCandidates } from "@/db/candidates/queries";
import { seedStudioDatabase } from "@/db/seed";

describe("Bank, Salary Sync, Additive Random Txns & Statement History Actions", () => {
  let tmpDir = "";

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-bank-actions-test-"));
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

  it("validates, creates, updates, and deletes banks and transactions", async () => {
    const [primary] = getAllCandidates();
    expect((await upsertBankAction({ slug: "BAD SLUG" })).ok).toBe(false);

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
    expect(dup).toEqual({ ok: false, error: 'A bank with slug "idbi" already exists.' });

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

    expect(
      (
        await upsertBankTransactionAction(
          {
            bankId: hdfc?.id ?? 0,
            sortOrder: 1,
            txnDate: "01 Nov 2026",
            details: "Test",
            debit: -10,
            credit: 0,
          },
          "hdfc",
        )
      ).ok,
    ).toBe(false);

    expect(
      await upsertBankTransactionAction(
        {
          bankId: hdfc?.id ?? 0,
          sortOrder: 1,
          txnDate: "01 Nov 2026",
          details: "Salary",
          debit: 0,
          credit: 1000,
        },
        "hdfc",
      ),
    ).toEqual({ ok: true });

    const hdfcWithTxn = getBankBySlug("hdfc");
    expect(hdfcWithTxn?.transactions).toHaveLength(1);
    expect(
      await deleteBankTransactionAction(hdfcWithTxn?.transactions[0]?.id ?? 0, "hdfc"),
    ).toEqual({ ok: true });
    expect(getBankBySlug("hdfc")?.transactions).toHaveLength(0);

    expect(await deleteBankAction(hdfc?.id ?? 0)).toEqual({ ok: true });
    expect(getAllBanks().some((b) => b.slug === "hdfc")).toBe(false);
  });

  it("syncs candidate invoices into bank salary credits and records export history", async () => {
    const idbi = getBankBySlug("idbi");
    expect(idbi).not.toBeNull();
    if (!idbi) return;

    const initialCount = idbi.transactions.length;
    const syncFirst = await syncBankSalaryAction(idbi.id, "idbi");
    expect(syncFirst.ok).toBe(true);
    if (syncFirst.ok) {
      expect(syncFirst.totalInvoices).toBe(6);
      expect(syncFirst.insertedCount).toBeGreaterThan(0);
    }

    const idbiAfterSync = getBankBySlug("idbi");
    expect(idbiAfterSync?.transactions.length).toBeGreaterThan(initialCount);

    const syncSecond = await syncBankSalaryAction(idbi.id, "idbi");
    expect(syncSecond).toMatchObject({ ok: true, linkedCount: 0, insertedCount: 0 });

    const prepared = await prepareBankStatementExportAction(idbi.id, "idbi", {
      fromIso: "2026-08-01",
      toIso: "2026-10-31",
    });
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
    expect(getBankBySlug("idbi")?.statementHistory[0]?.fileName).toBe(
      "AccountStatement_12-12-2026 10_00_00.pdf",
    );
  });
});
