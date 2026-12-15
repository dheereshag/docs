import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate, ensureSecondaryIdfcCandidate } from "../candidates/seed";
import { banks, bankTransactions } from "./schema";
import {
  IDFC_DEFAULT_METADATA,
  IDFC_INITIAL_SALARY_CREDIT_INR,
  INITIAL_TRANSACTIONS,
} from "./seed-data";
import { buildOntopSalaryDetails, parseBankTxnDate } from "@/lib/bank/format";
import { generateRandomBankTransactions } from "@/lib/bank/random-transactions";

export { IDFC_DEFAULT_METADATA } from "./seed-data";

export function seedBankDatabase(
  db: StudioDbOrTx = getStudioDb(),
  options: { reset?: boolean; candidateId?: number; idfcCandidateId?: number } = {},
): { seeded: boolean } {
  const { reset = false } = options;

  const existing = db.select().from(banks).limit(1).all();
  if (existing.length > 0 && !reset) {
    return { seeded: false };
  }

  if (reset) {
    db.delete(bankTransactions).run();
    db.delete(banks).run();
  }

  const candidateId = options.candidateId ?? ensureDefaultCandidate(db).id;
  const idfcCandidateId = options.idfcCandidateId ?? ensureSecondaryIdfcCandidate(db).id;

  const [idbiBank] = db
    .insert(banks)
    .values({
      candidateId,
      slug: "idbi",
      displayName: "Indian Bank",
      footerLabel: "Indian Bank | |",
      accountType: "Savings",
      accountNumber: "8199450523",
      branch: "Indiranagar Branch",
      ifsc: "IDIB000I522",
      currency: "INR",
      openingBalance: 144111.5,
      page1ItemCount: 5,
      expectedTxnCount: 16,
      password: "KAUSHLENDRA85492004",
      logoPath: "/banks/idbi/logo.jpg",
      watermarkPath: "/banks/idbi/watermark.jpg",
      pdfCreator: "JasperReports Library version 6.21.5-74d586df47b25dbd05bd0957999819196e59934a",
      pdfProducer: "OpenPDF 2.0.2",
    })
    .returning()
    .all();

  db.insert(bankTransactions)
    .values(
      INITIAL_TRANSACTIONS.map((txn, idx) => ({
        bankId: idbiBank.id,
        sortOrder: idx + 1,
        txnDate: txn.txnDate,
        details: txn.details,
        debit: txn.debit,
        credit: txn.credit,
      })),
    )
    .run();

  const idfcSalaryTxns = [
    {
      txnDate: "03 Nov 2026",
      details: buildOntopSalaryDetails("ONTOP1115469", "idfc"),
      debit: 0,
      credit: IDFC_INITIAL_SALARY_CREDIT_INR,
    },
    {
      txnDate: "03 Dec 2026",
      details: buildOntopSalaryDetails("ONTOP1159327", "idfc"),
      debit: 0,
      credit: IDFC_INITIAL_SALARY_CREDIT_INR,
    },
  ];
  const idfcRandomTxns = generateRandomBankTransactions({
    bankSlug: "idfc",
    openingBalance: IDFC_DEFAULT_METADATA.openingBalance,
    invoiceDates: ["05/11/2026", "05/12/2026"],
    existingSalaryTxns: idfcSalaryTxns,
    seed: "idfc-seed",
    today: new Date(2026, 11, 15),
  });
  const idfcCombinedTxns = [...idfcSalaryTxns, ...idfcRandomTxns].sort((a, b) => {
    const aTime = parseBankTxnDate(a.txnDate)?.getTime() ?? 0;
    const bTime = parseBankTxnDate(b.txnDate)?.getTime() ?? 0;
    return aTime - bTime;
  });

  const [idfcBank] = db
    .insert(banks)
    .values({
      candidateId: idfcCandidateId,
      slug: "idfc",
      ...IDFC_DEFAULT_METADATA,
      expectedTxnCount: idfcCombinedTxns.length,
    })
    .returning()
    .all();

  db.insert(bankTransactions)
    .values(
      idfcCombinedTxns.map((txn, idx) => ({
        bankId: idfcBank.id,
        sortOrder: idx + 1,
        txnDate: txn.txnDate,
        details: txn.details,
        debit: txn.debit,
        credit: txn.credit,
      })),
    )
    .run();

  return { seeded: true };
}
