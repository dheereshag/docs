import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { generateRandomBankTransactionsAction } from "@/app/actions/bank-transactions";
import { createStudioDatabase } from "@/db";
import { getBankBySlug } from "@/db/bank/queries";
import { seedStudioDatabase } from "@/db/seed";

describe("Additive Multi-Period Random Bank Transactions", () => {
  let tmpDir = "";

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-bank-period-test-"));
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

  it("preserves prior months verbatim when expanding statement period from 3 to 6 months", async () => {
    const idfc = getBankBySlug("idfc");
    expect(idfc).not.toBeNull();
    if (!idfc) return;

    const threeMonthSnap = idfc.transactions.map((t) => ({
      id: t.id,
      txnDate: t.txnDate,
      details: t.details,
      debit: t.debit,
      credit: t.credit,
    }));

    const sameRangeRes = await generateRandomBankTransactionsAction(idfc.id, "idfc", {
      fromIso: "2026-11-01",
      toIso: "2026-12-15",
    });
    expect(sameRangeRes).toEqual({ ok: true, insertedCount: 0 });

    const sixMonthRes = await generateRandomBankTransactionsAction(idfc.id, "idfc", {
      fromIso: "2026-08-01",
      toIso: "2026-12-15",
    });
    expect(sixMonthRes.ok).toBe(true);
    if (sixMonthRes.ok) {
      expect(sixMonthRes.insertedCount).toBeGreaterThan(0);
    }

    const afterExpand = getBankBySlug("idfc");
    expect(afterExpand).not.toBeNull();
    for (const prev of threeMonthSnap) {
      expect(
        afterExpand?.transactions.some((t) => t.id === prev.id && t.details === prev.details),
      ).toBe(true);
    }
  });
});
