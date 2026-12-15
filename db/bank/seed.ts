import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureDefaultCandidate, ensureSecondaryIdfcCandidate } from "../candidates/seed";
import { banks, bankTransactions } from "./schema";
import { buildOntopSalaryDetails, parseBankTxnDate } from "@/lib/bank/format";
import { generateRandomBankTransactions } from "@/lib/bank/random-transactions";

const INITIAL_SALARY_CREDIT_INR = 92000;
const IDFC_INITIAL_SALARY_CREDIT_INR = 280000;

export const IDFC_DEFAULT_METADATA = {
  displayName: "IDFC FIRST Bank",
  footerLabel:
    "REGISTERED OFFICE: IDFC FIRST BANK LIMITED, KRM Tower. 7th Floor, No. 1, Harrington Road, Chetpet, Chennai-600031, Tamilnadu, INDIA.",
  accountType: "Savings Regular 10k",
  accountNumber: "10294418507",
  customerId: "5226181370",
  communicationAddress:
    "C/O Arun Kumar Agarwal\nB-42 B Albatiya Road\nBalaji Puram Shahaganj\nAgra AGRA 282010 UTTAR\nPRADESH INDIA",
  emailMasked: "d********g@gmail.com",
  phoneMasked: "********5528",
  ckycMasked: "***********6482",
  nomination: "Not Registered",
  branch: "MOHALI PHASE 10 BRANCH",
  branchAddress: "GR FLR, SCF-15, PHASE-10,\nMOHALI, PUNJAB 160062",
  ifsc: "IDFB0021373",
  micr: "160751009",
  accountOpeningDate: "2026-07-18",
  accountStatus: "ACTIVE",
  currency: "INR",
  openingBalance: 42822,
  page1ItemCount: 12,
  password: "",
  logoPath: "/banks/idfc/logo.jpg",
  watermarkPath: null,
  pdfCreator: "IDFC FIRST Bank",
  pdfProducer: "IDFC FIRST Statement Engine",
} as const;

const INITIAL_TRANSACTIONS: Array<{
  txnDate: string;
  details: string;
  debit: number;
  credit: number;
}> = [
  {
    txnDate: "02 Aug 2026",
    details:
      "YESB0YBLUPI/Mr\nSANTOSHSAH /XXXXX\n/q607334392@ybl\n/UPI/657610294812/Paid\nvia SuperMoney",
    debit: 45,
    credit: 0,
  },
  {
    txnDate: "05 Aug 2026",
    details: "INWREMIT-G0822330980154-\nONTOP HOLDINGS INC-\nTRANGLO",
    debit: 0,
    credit: INITIAL_SALARY_CREDIT_INR,
  },
  {
    txnDate: "12 Aug 2026",
    details:
      "ICIC0DC0099/Ttonnik\n/XXXXX43449/getepay.mba\nndhan111649@icici\n/UPI/657748920153/Paid\nvia SuperMoney",
    debit: 25000,
    credit: 0,
  },
  {
    txnDate: "18 Aug 2026",
    details:
      "FDRL0002540/MALAY\nGUHA/XXXXX\n/malayguha1@fbl\n/UPI/657803317552/Paid\nvia SuperMoney",
    debit: 15000,
    credit: 0,
  },
  {
    txnDate: "27 Aug 2026",
    details: "PYTM0123456/SWIGGY\n/XXXXX89123/swiggy@icici\n/UPI/657812904812/Paid\nvia SuperMoney",
    debit: 320,
    credit: 0,
  },
  {
    txnDate: "02 Sep 2026",
    details: "PYTM0123456/ZEPTO\n/XXXXX31920/zepto@icici\n/UPI/657890123841/Paid\nvia SuperMoney",
    debit: 120,
    credit: 0,
  },
  {
    txnDate: "05 Sep 2026",
    details: "INWREMIT-G0822330980154-\nONTOP HOLDINGS INC-\nTRANGLO",
    debit: 0,
    credit: INITIAL_SALARY_CREDIT_INR,
  },
  {
    txnDate: "14 Sep 2026",
    details:
      "YESB0YBLUPI/Mr\nSANTOSHSAH /XXXXX\n/q607334392@ybl\n/UPI/657892019482/Paid\nvia SuperMoney",
    debit: 25000,
    credit: 0,
  },
  {
    txnDate: "21 Sep 2026",
    details:
      "AIRTEL001/AIRTEL BILL\n/XXXXX51139/airtelpayment\n@icici/UPI/657899201482\n/Paid via SuperMoney",
    debit: 499,
    credit: 0,
  },
  {
    txnDate: "24 Sep 2026",
    details: "PYTM0123456/ZEPTO\n/XXXXX31920/zepto@icici\n/UPI/657901847192/Paid\nvia SuperMoney",
    debit: 185,
    credit: 0,
  },
  {
    txnDate: "30 Sep 2026",
    details:
      "SBIN0017586/KAUSHLEND\nRA PRATAPSINGH\n/XXXXX51139/7389451139\n@ptsbi/UPI/657904389623\n/Paid via SuperMoney",
    debit: 50,
    credit: 0,
  },
  {
    txnDate: "02 Oct 2026",
    details: "PYTM0123456/SWIGGY\n/XXXXX89123/swiggy@icici\n/UPI/658001928412/Paid\nvia SuperMoney",
    debit: 240,
    credit: 0,
  },
  {
    txnDate: "05 Oct 2026",
    details: "INWREMIT-G0822330980154-\nONTOP HOLDINGS INC-\nTRANGLO",
    debit: 0,
    credit: INITIAL_SALARY_CREDIT_INR,
  },
  {
    txnDate: "06 Oct 2026",
    details:
      "ICIC0DC0099/Ttonnik\n/XXXXX43449/getepay.mba\nndhan111649@icici\n/UPI/658019385012/Paid\nvia SuperMoney",
    debit: 20000,
    credit: 0,
  },
  {
    txnDate: "15 Oct 2026",
    details:
      "YESB0YBLUPI/Mr\nSANTOSHSAH /XXXXX\n/q607334392@ybl\n/UPI/658049102834/Paid\nvia SuperMoney",
    debit: 25000,
    credit: 0,
  },
  {
    txnDate: "28 Oct 2026",
    details: "PYTM0123456/ZOMATO\n/XXXXX92817/zomato@icici\n/UPI/658102938471/Paid\nvia SuperMoney",
    debit: 350,
    credit: 0,
  },
];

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
