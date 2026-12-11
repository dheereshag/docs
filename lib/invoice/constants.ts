export const INVOICE_FIXED = {
  buyerCompany: "Amoeba Global FZ LLC",
  buyerAddress: "PO Box 10055, Ras Al Khaimah UNITED ARAB EMIRATES",
  buyerTaxId: "0000004036244",
  prefix: "ONTOP",
  minStep: 35000,
  maxStep: 48000,
  defaultBaseInvoiceNumber: 1074823,
  companyName: "Ontop Holdings Inc",
  companyAddress:
    "Ontop Holdings Inc. - 251 Little Falls Drive, Wilmington, New Castle County, Delaware, 19808 | www.getontop.com",
  pdfTitle: "Invoice",
  pdfAuthor: "Ontop Holdings Inc",
  pdfCreator: "Ontop Holdings Inc",
  pdfProducer: "iText® 5.5.13.3 ©2000-2026 iText Group NV (AGPL-version)",
  pdfSubject: "Contract",
} as const;

/** Used only when explicitly seeding offline (`--offline` or `fetchFx: false` in tests). */
export const DEFAULT_OFFLINE_SEED_RATE = 82.15;
