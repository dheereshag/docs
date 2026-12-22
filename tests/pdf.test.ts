import { describe, expect, it } from "vitest";
import { createStudioDatabase } from "@/db";
import { getAllBanks } from "@/db/bank/queries";
import { getInvoicesData } from "@/db/invoice/queries";
import { seedStudioDatabase } from "@/db/seed";
import { getTaxhoaData } from "@/db/taxhoa/queries";
import { buildBankStatementPdf } from "@/lib/pdf/bank-statement";
import { buildInvoicePdf } from "@/lib/pdf/invoice";
import { loadNodeAssets, loadNodeTaxhoaFonts } from "@/lib/pdf/node-assets";
import { buildTaxhoaHikePdf, buildTaxhoaPdf } from "@/lib/pdf/taxhoa";
import { computeSvgRasterDimensions, PDF_SVG_RASTER_WIDTH } from "@/lib/pdf/types";
import { resolveTaxhoaHikes } from "@/lib/taxhoa/hikes";
import {
  buildTaxhoaHikeLetterDocument,
  buildTaxhoaLetterDocument,
  isTaxhoaLetterReady,
} from "@/lib/taxhoa/letter-content";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

describe("jsPDF document builders", () => {
  it("generates valid PDF bytes across Invoice, Bank, and TaxHoa modules", async () => {
    const { sqlite, db } = createStudioDatabase(":memory:");
    sqlite.exec(STUDIO_SCHEMA_SQL);
    await seedStudioDatabase(db, { fetchFx: false });

    // 1. Invoice PDF
    const { settings, invoices } = getInvoicesData(db);
    const invoiceDoc = buildInvoicePdf({
      settings,
      slip: invoices[0],
    });
    const invoiceText = Buffer.from(invoiceDoc.output("arraybuffer")).toString("latin1");
    expect(invoiceText.startsWith("%PDF-")).toBe(true);
    expect(invoiceText).toContain("Tax ID:0000004036244");
    expect(invoiceText).toContain("92,000.00 INR");

    // 2. Bank Statement PDFs (encrypted, unencrypted 1-page, and overflow)
    const banks = getAllBanks(db);
    const idbi = banks.find((b) => b.slug === "idbi");
    expect(idbi).toBeDefined();
    if (idbi) {
      const bankAssets = loadNodeAssets([idbi.logoPath, idbi.watermarkPath]);
      const bankDoc = buildBankStatementPdf({ bank: idbi, assets: bankAssets });
      const bankText = Buffer.from(bankDoc.output("arraybuffer")).toString("latin1");
      expect(bankText.startsWith("%PDF-")).toBe(true);
      expect(bankText).toContain("/Encrypt");
      expect(bankDoc.getNumberOfPages()).toBeGreaterThanOrEqual(2);

      const overflowDoc = buildBankStatementPdf({
        bank: { ...idbi, page1ItemCount: 30 },
        assets: bankAssets,
      });
      expect(overflowDoc.getNumberOfPages()).toBeGreaterThanOrEqual(2);
    }

    const idfc = banks.find((b) => b.slug === "idfc");
    expect(idfc).toBeDefined();
    if (idfc) {
      const idfcAssets = loadNodeAssets([idfc.logoPath]);
      const idfcDoc = buildBankStatementPdf({ bank: idfc, assets: idfcAssets });
      const idfcText = Buffer.from(idfcDoc.output("arraybuffer")).toString("latin1");
      expect(idfcText.startsWith("%PDF-")).toBe(true);
      expect(idfcText).not.toContain("/Encrypt");
      expect(idfcDoc.getNumberOfPages()).toBeGreaterThanOrEqual(3);
      expect(idfcText).toContain("5226181370");
      expect(idfcText).toContain("IDFB0021373");
      expect(idfcText).toContain("DHEERESH AGARWAL");
      expect(idfcText).toContain("COMMONLY USED ABBREVIATIONS");
      expect(idfcText).toContain("End of the statement");

      const rangedDoc = buildBankStatementPdf({
        bank: idfc,
        assets: idfcAssets,
        periodRange: { fromIso: "2026-11-15", toIso: "2026-12-15" },
      });
      const rangedText = Buffer.from(rangedDoc.output("arraybuffer")).toString("latin1");
      expect(rangedText).toContain("2026-11-15 TO 2026-12-15");
    }

    // 3. TaxHoa PDFs with embedded Inter TrueType fonts
    const taxhoa = getTaxhoaData(db);
    const taxhoaAssets = loadNodeAssets([
      "/taxhoa/logo.svg",
      "/taxhoa/seal.png",
      "/taxhoa/sign.png",
    ]);
    expect(taxhoaAssets["/taxhoa/logo.svg"]).toMatchObject({
      width: PDF_SVG_RASTER_WIDTH,
      height: 152,
    });
    expect(computeSvgRasterDimensions(2711, 857)).toEqual({ width: 480, height: 152 });
    const taxhoaFonts = loadNodeTaxhoaFonts();
    expect(taxhoaFonts.length).toBe(5);

    for (const letter of taxhoa.letters) {
      const customTaxhoa = {
        ...taxhoa,
        offerReleaseDate: "June 10, 2024",
        offerDeadline: "June 13, 2024",
        joiningDate: "August 20, 2024",
        offerCompensationInr: 75000,
        formattedSalaryInr: "INR 75,000",
      };
      const model = buildTaxhoaLetterDocument(letter, customTaxhoa);
      expect(model.blocks.length).toBeGreaterThanOrEqual(3);
      if (letter.slug === "offer") {
        expect(model.headerDate).toBe("June 10, 2024");
        expect(JSON.stringify(model.blocks)).toContain("June 13, 2024");
        expect(JSON.stringify(model.blocks)).toContain("August 20, 2024");
        expect(JSON.stringify(model.blocks)).not.toContain("by signing below");

        const internDoc = buildTaxhoaLetterDocument(letter, {
          ...customTaxhoa,
          isUnpaidIntern: true,
          relievingDate: null,
          issueDate: null,
        });
        expect(internDoc.subjectBanner?.highlight).toBe("Offer of Unpaid Internship");
        expect(JSON.stringify(internDoc.blocks)).toContain("no stipend");
        expect(JSON.stringify(internDoc.blocks)).not.toContain("INR 75,000");
        expect(isTaxhoaLetterReady(letter, { relievingDate: null, issueDate: null })).toBe(true);
      } else {
        expect(isTaxhoaLetterReady(letter, { relievingDate: null, issueDate: null })).toBe(false);
        expect(() =>
          buildTaxhoaLetterDocument(letter, {
            ...customTaxhoa,
            relievingDate: null,
            issueDate: null,
          }),
        ).toThrow(/Relieving date and letter issue date are required/);
      }

      const letterDoc = buildTaxhoaPdf({
        letter,
        taxhoa: customTaxhoa,
        assets: taxhoaAssets,
        fonts: taxhoaFonts,
      });
      const letterBytes = Buffer.from(letterDoc.output("arraybuffer"));
      const letterText = letterBytes.toString("latin1");
      expect(letterBytes.byteLength).toBeLessThan(750_000);
      expect(letterText.startsWith("%PDF-")).toBe(true);
      expect(letterDoc.getNumberOfPages()).toBe(1);
      expect(letterText).not.toContain("EBGaramond");
      expect(letterText).not.toContain("Signature of the Candidate");
      expect(letterText).toContain("Inter");
      const creationMatch = letterText.match(
        /\/CreationDate \(D:(\d{8})(\d{2})(\d{2})(\d{2})[^)]*\)/,
      );
      expect(creationMatch).not.toBeNull();
      expect(creationMatch?.[1]).toBe(letter.slug === "offer" ? "20240610" : "20261005");
      const creationHour = Number(creationMatch?.[2]);
      const creationMinute = Number(creationMatch?.[3]);
      const creationSecond = Number(creationMatch?.[4]);
      expect(creationHour).toBeGreaterThanOrEqual(10);
      expect(creationHour).toBeLessThanOrEqual(18);
      expect(creationMinute).toBeGreaterThanOrEqual(0);
      expect(creationMinute).toBeLessThanOrEqual(59);
      expect(creationSecond).toBeGreaterThanOrEqual(0);
      expect(creationSecond).toBeLessThanOrEqual(59);

      if (letter.slug === "offer") {
        const seededDoc = buildTaxhoaPdf({
          letter,
          taxhoa: customTaxhoa,
          assets: taxhoaAssets,
          fonts: taxhoaFonts,
          rng: (() => {
            const vals = [0.25, 0.5, 0.75];
            let idx = 0;
            return () => vals[idx++] ?? 0;
          })(),
        });
        const seededText = Buffer.from(seededDoc.output("arraybuffer")).toString("latin1");
        expect(seededText).toContain("/CreationDate (D:20240610123045");

        // Graceful fallback when optional custom fonts are omitted
        const fallbackDoc = buildTaxhoaPdf({
          letter,
          taxhoa: customTaxhoa,
          assets: taxhoaAssets,
        });
        const fallbackText = Buffer.from(fallbackDoc.output("arraybuffer")).toString("latin1");
        expect(fallbackText.startsWith("%PDF-")).toBe(true);
        expect(fallbackDoc.getNumberOfPages()).toBe(1);
      }
    }

    // 4. TaxHoa Hike / Salary Revision PDFs (promotion + note, unpaid intern conversion, fallback fonts)
    const [promoHike] = resolveTaxhoaHikes({
      hikes: [
        {
          id: 10,
          settingsId: taxhoa.id,
          letterDate: "March 25, 2026",
          effectiveDate: "April 01, 2026",
          effectiveDateIso: "2026-04-01",
          previousCompensationInr: null,
          revisedCompensationInr: 110400,
          newRole: "Senior Software Engineer",
          note: "Recognized for leading core backend architecture and reliability.",
          metadataDateIso: new Date(2026, 2, 25, 11, 0, 0).toISOString(),
        },
      ],
      context: {
        offerCompensationInr: 92000,
        isUnpaidIntern: false,
        candidateRole: taxhoa.candidate.role,
      },
    });
    const hikeModel = buildTaxhoaHikeLetterDocument(promoHike, taxhoa);
    expect(hikeModel.subjectBanner?.highlight).toBe("Salary Revision Letter");
    expect(hikeModel.blocks.some((b) => b.kind === "table")).toBe(true);
    expect(JSON.stringify(hikeModel.blocks)).toContain("INR 1,10,400");
    expect(JSON.stringify(hikeModel.blocks)).toContain("+20%");
    expect(JSON.stringify(hikeModel.blocks)).toContain("Senior Software Engineer");
    expect(JSON.stringify(hikeModel.blocks)).toContain("leading core backend architecture");

    const hikeDoc = buildTaxhoaHikePdf({
      hike: promoHike,
      taxhoa,
      assets: taxhoaAssets,
      fonts: taxhoaFonts,
      rng: (() => {
        const vals = [0.1, 0.25, 0.5];
        let idx = 0;
        return () => vals[idx++] ?? 0;
      })(),
    });
    const hikeBytes = Buffer.from(hikeDoc.output("arraybuffer"));
    const hikeText = hikeBytes.toString("latin1");
    expect(hikeBytes.byteLength).toBeLessThan(750_000);
    expect(hikeText.startsWith("%PDF-")).toBe(true);
    expect(hikeDoc.getNumberOfPages()).toBe(1);
    expect(hikeText).toContain("Inter");
    expect(hikeText).not.toContain("Signature of the Candidate");
    expect(hikeText).toContain("/CreationDate (D:20260325101530");

    const [internHike] = resolveTaxhoaHikes({
      hikes: [
        {
          id: 11,
          settingsId: taxhoa.id,
          letterDate: "January 02, 2026",
          effectiveDate: "January 05, 2026",
          effectiveDateIso: "2026-01-05",
          previousCompensationInr: null,
          revisedCompensationInr: 45000,
          newRole: null,
          note: null,
          metadataDateIso: new Date(2026, 0, 2, 11, 0, 0).toISOString(),
        },
      ],
      context: {
        offerCompensationInr: 0,
        isUnpaidIntern: true,
        candidateRole: taxhoa.candidate.role,
      },
    });
    const internHikeModel = buildTaxhoaHikeLetterDocument(internHike, {
      ...taxhoa,
      isUnpaidIntern: true,
    });
    expect(JSON.stringify(internHikeModel.blocks)).toContain("New");
    expect(JSON.stringify(internHikeModel.blocks)).not.toContain("NaN");
    expect(JSON.stringify(internHikeModel.blocks)).not.toContain("Infinity");
    const internHikeFallback = buildTaxhoaHikePdf({
      hike: internHike,
      taxhoa: { ...taxhoa, isUnpaidIntern: true },
      assets: taxhoaAssets,
    });
    expect(internHikeFallback.getNumberOfPages()).toBe(1);

    sqlite.close();
  }, 15_000);
});
