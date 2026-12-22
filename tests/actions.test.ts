import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

import { deleteCandidateAction, upsertCandidateAction } from "@/app/actions/candidate";
import { syncInvoiceFxRatesAction, updateInvoiceSettingsAction } from "@/app/actions/invoice";
import {
  deleteTaxhoaHikeAction,
  updateTaxhoaSettingsAction,
  upsertTaxhoaHikeAction,
} from "@/app/actions/taxhoa";
import { createStudioDatabase } from "@/db";
import { getBankBySlug } from "@/db/bank/queries";
import { getAllCandidates } from "@/db/candidates/queries";
import { getInvoicesData } from "@/db/invoice/queries";
import { seedStudioDatabase } from "@/db/seed";
import { getTaxhoaData } from "@/db/taxhoa/queries";
import { INVOICE_FIXED } from "@/lib/invoice/constants";

describe("Candidate, Invoice, and TaxHoa Server Actions", () => {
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

  it("creates, updates, enforces unique PAN/FKs on, and deletes candidates", async () => {
    const [primary] = getAllCandidates();
    expect(primary).toBeDefined();

    const blockedDelete = await deleteCandidateAction(primary.id);
    expect(blockedDelete.ok).toBe(false);

    const updatedPrimary = await upsertCandidateAction({
      ...primary,
      firstName: "Jane",
      middleName: "",
      lastName: "Candidate",
      monthlyCompensationInr: 120000,
    });
    expect(updatedPrimary.ok).toBe(true);

    expect(getTaxhoaData().candidate.fullName).toBe("Jane Candidate");
    expect(getTaxhoaData().candidate.monthlyCompensationInr).toBe(120000);
    expect(getTaxhoaData().formattedSalaryInr).toBe("INR 92,000");
    expect(getInvoicesData().settings.candidate.fullName).toBe("Jane Candidate");
    expect(getBankBySlug("idbi")?.candidate.fullName).toBe("Jane Candidate");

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

    if (createdId) {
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

      expect(await deleteCandidateAction(createdId)).toEqual({ ok: true });
    }
  });

  it("validates and persists invoice regeneration and FX sync", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response(JSON.stringify({ usd: { inr: 84.123456 } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
    );

    const initial = getInvoicesData();
    const prevLastInvoiceNum = Number(
      initial.invoices[initial.invoices.length - 1]?.invoiceNo.replace(INVOICE_FIXED.prefix, ""),
    );

    expect((await updateInvoiceSettingsAction({ ...initial.settings, slipCount: 0 })).ok).toBe(
      false,
    );
    expect(
      (await updateInvoiceSettingsAction({ ...initial.settings, candidateId: 999999 })).ok,
    ).toBe(false);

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
    expect(after.invoices.every((s) => s.exchangeRate === 84.123456)).toBe(true);
    expect(after.invoices.every((s) => s.rateText === "1 USD = 84.123456 INR")).toBe(true);

    const newLastInvoiceNum = Number(
      after.invoices[after.invoices.length - 1]?.invoiceNo.replace(INVOICE_FIXED.prefix, ""),
    );
    expect(newLastInvoiceNum).toBeGreaterThan(prevLastInvoiceNum);

    expect(await syncInvoiceFxRatesAction()).toEqual({ ok: true, updatedCount: 3 });
    fetchSpy.mockRestore();
  });

  it("enforces strict chronological dates, paired null relieving/issue dates, and unpaid intern flag", async () => {
    const initial = getTaxhoaData();
    expect((await updateTaxhoaSettingsAction({ ...initial, joiningDate: "  " })).ok).toBe(false);
    expect((await updateTaxhoaSettingsAction({ ...initial, candidateId: 999999 })).ok).toBe(false);
    expect(
      (
        await updateTaxhoaSettingsAction({
          ...initial,
          offerReleaseDate: "June 10, 2024",
          joiningDate: "June 10, 2024",
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await updateTaxhoaSettingsAction({
          ...initial,
          relievingDate: "May 05, 2025",
          issueDate: null,
        })
      ).ok,
    ).toBe(false);

    const saved = await updateTaxhoaSettingsAction({
      ...initial,
      isUnpaidIntern: true,
      offerReleaseDate: "June 10, 2024",
      offerCompensationInr: 72000,
      joiningDate: "August 20, 2024",
      relievingDate: null,
      issueDate: null,
    });
    expect(saved).toEqual({ ok: true });

    const after = getTaxhoaData();
    expect(after.isUnpaidIntern).toBe(true);
    expect(after.offerReleaseDate).toBe("June 10, 2024");
    expect(after.offerDeadline).toBe("June 13, 2024");
    expect(after.joiningDate).toBe("August 20, 2024");
    expect(after.relievingDate).toBeNull();
    expect(after.issueDate).toBeNull();
    expect(after.offerCompensationInr).toBe(72000);
    expect(after.formattedSalaryInr).toBe("INR 72,000");
    expect(after.companyShort).toBe(initial.companyShort);
    expect(after.hikes).toEqual([]);
  });

  it("creates, chains, updates, cross-guards dates, and deletes TaxHoa hike letters without mutating candidates", async () => {
    const initial = getTaxhoaData();
    const candidateBefore = initial.candidate;

    const first = await upsertTaxhoaHikeAction({
      settingsId: initial.id,
      letterDate: "December 20, 2024",
      effectiveDate: "January 01, 2025",
      previousCompensationInr: null,
      revisedCompensationInr: 60000,
      newRole: "Software Engineer",
      note: "Converted to full-time role.",
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.hike.resolvedPreviousCompensationInr).toBe(0);
    expect(first.hike.previousCompensationSource).toBe("unpaid-intern");
    expect(first.hike.increasePercent).toBeNull();

    // Reject duplicate effective date
    const dup = await upsertTaxhoaHikeAction({
      settingsId: initial.id,
      letterDate: "December 21, 2024",
      effectiveDate: "January 01, 2025",
      previousCompensationInr: null,
      revisedCompensationInr: 70000,
    });
    expect(dup.ok).toBe(false);

    // Second hike chains automatically from first hike
    const second = await upsertTaxhoaHikeAction({
      settingsId: initial.id,
      letterDate: "June 25, 2025",
      effectiveDate: "July 01, 2025",
      previousCompensationInr: null,
      revisedCompensationInr: 75000,
      newRole: "Senior Software Engineer",
      note: "Mid-year promotion.",
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.hike.resolvedPreviousCompensationInr).toBe(60000);
    expect(second.hike.previousCompensationSource).toBe("prior-hike");
    expect(second.hike.increasePercent).toBe(25);
    expect(second.hike.previousRole).toBe("Software Engineer");

    // Cross-guard prevents moving joiningDate past saved hike or relievingDate before saved hike
    expect(
      (
        await updateTaxhoaSettingsAction({
          ...initial,
          joiningDate: "February 01, 2025",
        })
      ).ok,
    ).toBe(false);
    expect(
      (
        await updateTaxhoaSettingsAction({
          ...initial,
          relievingDate: "June 01, 2025",
          issueDate: "June 10, 2025",
        })
      ).ok,
    ).toBe(false);

    // Update second hike with manual previous salary override
    const updatedSecond = await upsertTaxhoaHikeAction({
      id: second.hike.id,
      settingsId: initial.id,
      letterDate: "June 25, 2025",
      effectiveDate: "July 01, 2025",
      previousCompensationInr: 65000,
      revisedCompensationInr: 78000,
      newRole: "Senior Software Engineer",
      note: "Mid-year promotion with manual baseline.",
    });
    expect(updatedSecond.ok).toBe(true);
    if (updatedSecond.ok) {
      expect(updatedSecond.hike.resolvedPreviousCompensationInr).toBe(65000);
      expect(updatedSecond.hike.previousCompensationSource).toBe("override");
      expect(updatedSecond.hike.increasePercent).toBe(20);
    }

    // Candidate profile remains completely decoupled
    const afterCandidate = getTaxhoaData().candidate;
    expect(afterCandidate.role).toBe(candidateBefore.role);
    expect(afterCandidate.monthlyCompensationInr).toBe(candidateBefore.monthlyCompensationInr);

    // Delete both hikes cleanly
    expect(await deleteTaxhoaHikeAction(second.hike.id)).toEqual({ ok: true });
    expect(await deleteTaxhoaHikeAction(first.hike.id)).toEqual({ ok: true });
    expect((await deleteTaxhoaHikeAction(999999)).ok).toBe(false);
    expect(getTaxhoaData().hikes).toEqual([]);
  });
});
