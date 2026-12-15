export const INITIAL_SALARY_CREDIT_INR = 92000;
export const IDFC_INITIAL_SALARY_CREDIT_INR = 280000;

export const IDFC_DEFAULT_METADATA = {
  displayName: "IDFC FIRST Bank",
  footerLabel:
    "REGISTERED OFFICE: IDFC FIRST BANK LIMITED, KRM Tower. 7th Floor, No. 1, Harrington Road, Chetpet, Chennai-600031, Tamilnadu, INDIA.",
  accountType: "Savings Regular 10k",
  accountNumber: "10294418507",
  customerId: "5226181370",
  communicationAddress:
    "C/O Arun Kumar Agarwal\nB-42 B Albatiya Road\nBalaji Puram Shahaganj\nAGRA 282010 UTTAR\nPRADESH INDIA",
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

export const INITIAL_TRANSACTIONS: Array<{
  txnDate: string;
  details: string;
  debit: number;
  credit: number;
}> = [
  {
    txnDate: "02 Aug 2026",
    details:
      "HDFC0000001/MANORMA\nAGARWAL /XXXXX\n/7455021@hdfcbank\n/UPI/657610294812/Paid\nvia SuperMoney",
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
    txnDate: "09 Aug 2026",
    details:
      "ICIC0DC0099/AMAZON PAY\n/XXXXX33491/amazonpay@icici\n/UPI/657690182734/Paid\nvia SuperMoney",
    debit: 1299,
    credit: 0,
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
    txnDate: "22 Aug 2026",
    details:
      "HDFC0000240/BIGBASKET\n/XXXXX55210/bigbasket@hdfcbank\n/UPI/657809182734/Paid\nvia SuperMoney",
    debit: 1420,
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
    txnDate: "10 Sep 2026",
    details:
      "UTIB0000100/FLIPKART\n/XXXXX78120/flipkart@axisbank\n/UPI/657891029384/Paid\nvia SuperMoney",
    debit: 1499,
    credit: 0,
  },
  {
    txnDate: "14 Sep 2026",
    details:
      "HDFC0000001/MANORMA\nAGARWAL /XXXXX\n/7455021@hdfcbank\n/UPI/657892019482/Paid\nvia SuperMoney",
    debit: 25000,
    credit: 0,
  },
  {
    txnDate: "18 Sep 2026",
    details:
      "ICIC0000106/APOLLO PHARMACY\n/XXXXX61209/apollopharmacy@icici\n/UPI/657895019283/Paid\nvia SuperMoney",
    debit: 620,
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
    txnDate: "11 Oct 2026",
    details: "SBIN0001234/IRCTC\n/XXXXX44190/irctc@sbi\n/UPI/658032910485/Paid\nvia SuperMoney",
    debit: 960,
    credit: 0,
  },
  {
    txnDate: "15 Oct 2026",
    details:
      "HDFC0000001/MANORMA\nAGARWAL /XXXXX\n/7455021@hdfcbank\n/UPI/658049102834/Paid\nvia SuperMoney",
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
