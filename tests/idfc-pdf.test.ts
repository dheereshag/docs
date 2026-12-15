import { jsPDF } from "jspdf";
import { describe, expect, it } from "vitest";
import { createStudioDatabase } from "@/db";
import { getBankBySlug } from "@/db/bank/queries";
import { seedStudioDatabase } from "@/db/seed";
import { buildIdfcBankStatementPdf } from "@/lib/pdf/idfc-statement";
import {
  buildIdfcColumns,
  measureIdfcTransactionRow,
  normalizeIdfcParticulars,
  wrapIdfcParticulars,
} from "@/lib/pdf/idfc/ledger-table";
import { drawIdfcRichParagraph } from "@/lib/pdf/idfc/rich-text";
import { loadNodeAssets } from "@/lib/pdf/node-assets";
import { STUDIO_SCHEMA_SQL } from "./test-helpers";

describe("IDFC statement Particulars wrapping, geometry, copy, and multi-page overflow", () => {
  it("normalizes spaces before slashes and wraps Particulars BEFORE '/'", () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const cols = buildIdfcColumns(20, 552);
    expect(cols.map((c) => c.width)).toEqual([65, 60, 155, 48, 71, 73, 80]);

    const rawLegacy = "UPI/DR/671506810456/MANORMA /HDFC/7455021/Paid via CRED";
    expect(normalizeIdfcParticulars(rawLegacy)).toBe(
      "UPI/DR/671506810456/MANORMA/HDFC/7455021/Paid via CRED",
    );
    expect(normalizeIdfcParticulars("MANORMA\t /HDFC\n/7455021")).toBe("MANORMA/HDFC\n/7455021");

    const twoLine = measureIdfcTransactionRow(doc, rawLegacy, cols[2]!.width);
    expect(twoLine.wrappedDetails).toEqual([
      "UPI/DR/671506810456/MANORMA",
      "/HDFC/7455021/Paid via CRED",
    ]);
    expect(twoLine.rowHeight).toBe(25);

    const threeLine = measureIdfcTransactionRow(
      doc,
      "UPI/CR/641505813738/ARUN AGARWAL /SBIN/8821045/Sent using Paytm UPI",
      cols[2]!.width,
    );
    expect(threeLine.wrappedDetails.length).toBe(3);
    expect(threeLine.wrappedDetails.every((line) => doc.getTextWidth(line) <= 141)).toBe(true);
    expect(threeLine.wrappedDetails.every((line) => !line.endsWith("/"))).toBe(true);
    expect(threeLine.rowHeight).toBe(35);

    const fourLine = measureIdfcTransactionRow(
      doc,
      "UPI/DR/699911223344/LONG MERCHANT NAME/HDFC/9988776655/Sent using SuperMoney Payment App Extra Text",
      cols[2]!.width,
    );
    expect(fourLine.wrappedDetails.length).toBeGreaterThanOrEqual(4);
    expect(fourLine.rowHeight).toBe(fourLine.wrappedDetails.length * 10 + 5);

    expect(measureIdfcTransactionRow(doc, "", cols[2]!.width).rowHeight).toBe(25);
    const unbroken = wrapIdfcParticulars(doc, "A".repeat(80), 141);
    expect(unbroken.length).toBeGreaterThan(1);
    expect(unbroken.every((line) => doc.getTextWidth(line) <= 141)).toBe(true);
  });

  it("honors explicit newline breaks and pure #0000FF link strokes without word collisions", () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    const url = "https://www.idfcfirst.bank.in/personal-banking/payments/cards/debit-card";
    const nextY = drawIdfcRichParagraph({
      doc,
      runs: [
        { text: "Never share OTP, internet banking\nvisit " },
        { text: url, url },
        { text: " or call us" },
      ],
      x: 40.5,
      startY: 100,
      maxWidth: 525,
      lineHeight: 12,
      fontSize: 9,
    });
    expect(nextY).toBe(124);

    const pdfLatin1 = Buffer.from(doc.output("arraybuffer")).toString("latin1");
    expect(pdfLatin1).toContain("0. 0. 1. RG");
    expect(pdfLatin1).toContain("0. 0. 1. rg");
    expect(pdfLatin1).toContain("0.75 w");
    expect(pdfLatin1).toContain("(Never share OTP, internet banking) Tj");

    const urlTd = pdfLatin1.match(/([0-9.]+)\s+[0-9.]+\s+Td\s*\n?\([^)]*debit-card\)\s*Tj/);
    const postTd = pdfLatin1.match(/([0-9.]+)\s+[0-9.]+\s+Td\s*\n?\(or call us\)\s*Tj/);
    expect(urlTd).not.toBeNull();
    expect(postTd).not.toBeNull();
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    expect(Number(postTd![1]) - Number(urlTd![1])).toBeGreaterThan(doc.getTextWidth(url) + 3.0);
  });

  it("paginates 3+ ledger pages cleanly and renders reference copy, URLs, and styles", async () => {
    const { sqlite, db } = createStudioDatabase(":memory:");
    sqlite.exec(STUDIO_SCHEMA_SQL);
    await seedStudioDatabase(db, { fetchFx: false });

    const idfc = getBankBySlug("idfc", db);
    expect(idfc).not.toBeNull();
    if (!idfc) return;

    const manyTxns = Array.from({ length: 54 }, (_, idx) => ({
      id: idx + 1,
      bankId: idfc.id,
      invoiceId: null,
      sortOrder: idx + 1,
      txnDate: idx % 2 === 0 ? "05 Nov 2026" : "03 Dec 2026",
      details:
        idx % 3 === 0
          ? `UPI/CR/6415058137${String(idx).padStart(2, "0")}/ARUN AGARWAL /SBIN/8821045/Sent using Paytm UPI`
          : idx % 3 === 1
            ? `UPI/DR/6715068104${String(idx).padStart(2, "0")}/MANORMA /HDFC/7455021/Paid via CRED`
            : `UPI/DR/6888990011${String(idx).padStart(2, "0")}/EXTRA LONG VENDOR NAME /ICIC/4455667788/Paid via SuperMoney Enterprise Channel`,
      debit: idx % 3 === 0 ? 0 : 450,
      credit: idx % 3 === 0 ? 1200 : 0,
    }));

    const assets = loadNodeAssets([idfc.logoPath]);
    const doc = buildIdfcBankStatementPdf({
      bank: { ...idfc, transactions: manyTxns },
      assets,
    });

    // At least 3 ledger pages + 1 final info page = 4+ total pages
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(4);

    const pdfLatin1 = Buffer.from(doc.output("arraybuffer")).toString("latin1");
    const tjTokens = Array.from(
      pdfLatin1.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g),
      (m) => m[1] ?? "",
    );
    const extractedText = tjTokens.join(" ");

    expect(pdfLatin1).toContain("1. w");
    expect(pdfLatin1).toContain("0. 0. 1. rg");
    expect(
      tjTokens.some(
        (t) => /\s+\//.test(t) && !t.includes("and / or") && !t.includes("letter / emailer"),
      ),
    ).toBe(false);
    expect(tjTokens.some((t) => t.startsWith("/HDFC/7455021/Paid via CRED"))).toBe(true);
    expect(extractedText).toContain(
      "https://www.idfcfirst.bank.in/personal-banking/payments/cards/debit-card",
    );
    expect(extractedText).toContain("Mr. Vipul Raj, PNO");
    expect(extractedText).toContain("Gigaplex Raheja Mindspace");
    expect(extractedText).toContain("\x96 400708");
    expect(extractedText).toContain("\x92Value date\x92");
    expect(extractedText).toContain("------- End of the statement -------");
    expect(extractedText).toContain(`Page 1 of ${doc.getNumberOfPages()}`);
    expect(extractedText).toContain(`Page ${doc.getNumberOfPages()} of ${doc.getNumberOfPages()}`);
    expect(extractedText).toContain(
      "Never share your card number, PIN, CVV, OTP, internet banking",
    );

    // Long multi-line accountType should push CURRENCY down without overlap
    const multiLineDoc = buildIdfcBankStatementPdf({
      bank: { ...idfc, accountType: "Savings Regular 10k Priority Advantage", transactions: [] },
      assets,
    });
    const multiLatin1 = Buffer.from(multiLineDoc.output("arraybuffer")).toString("latin1");
    expect(multiLatin1).toContain("(CURRENCY) Tj");

    sqlite.close();
  });
});
