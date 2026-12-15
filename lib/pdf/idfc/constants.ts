import type { IdfcTextRun } from "./rich-text";

export const IDFC_ABBREVIATIONS: Array<[string, string]> = [
  ["A2A", "Account to Account"],
  ["ATM", "Automated Teller Machine"],
  ["CR", "Credit"],
  ["CVV", "Card Verification Value"],
  ["DR", "Debit"],
  ["FD", "Fixed Deposit"],
  ["FT", "Fund Transfer"],
  ["FT-REV", "Fund Transfer Reversal"],
  ["Fund Trf", "Fund Transfer"],
  ["IDFC", "Infrastructure Development Finance Company"],
  ["IFSC", "Indian Financial System Code"],
  ["IFT", "Internet Fund Transfer"],
  ["IMPS", "Immediate Payment Service"],
  ["IMPS-CIB", "IMPS Corporate Indian Banking"],
  ["IMPS-INET", "Immediate Payment Service Internet Banking"],
  ["IMPS-RIB", "Immediate Payment Service Retail Internet Banking"],
  ["MICR", "Magnetic Ink Character Recognition"],
  ["NEFT", "National Electronic Funds Transfer"],
  ["OTP", "One Time Password"],
  ["PIN", "Personal Identification Number"],
  ["POS", "Point of Sale"],
  ["RD", "Recurring Deposit"],
  ["RTGS", "Real Time Gross Settlement Systems"],
  ["SI", "Standing Instruction"],
  ["TPT", "Third Party Transfer"],
  ["TRF", "Transfer"],
  ["TXN", "Transaction"],
  ["UPI", "Unified Payment Interface"],
  ["URN", "Unique Reference Number"],
];

export const IDFC_DEFAULT_REGISTERED_OFFICE =
  "REGISTERED OFFICE: IDFC FIRST BANK LIMITED, KRM Tower. 7th Floor, No. 1, Harrington Road, Chetpet, Chennai-600031, Tamilnadu, INDIA.";

export const IDFC_IMPORTANT_MESSAGES: IdfcTextRun[][] = [
  [
    {
      text: "Unless the account holder notifies the bank immediately of any discrepancy observed in this statement, the entries presented will be deemed confirmed.",
    },
  ],
  [
    {
      text: "The displayed closing balance reflects both credit balance and/or overdraft limit together with funds pending clearance, while excluding any amount marked under lien. Therefore, the shown closing balance may differ from the effective available balance; please contact your branch for clarifications.",
    },
  ],
  [
    {
      text: "'Value date' represents the effective date of each debit or credit entry in the account.",
    },
  ],
  [
    {
      text: "The bank does not send emails requesting Internet Banking Login IDs, passwords, debit/credit card numbers, account numbers, or confidential credentials. If you receive any message resembling official communication of this kind, do not reply and forward complete details to",
    },
    { text: "banker@idfcfirstbank.com", url: "mailto:banker@idfcfirstbank.com" },
  ],
  [{ text: "This statement is system-generated and does not require a physical signature." }],
  [
    {
      text: "Eligible deposit accounts are insured under the Deposit Insurance and Credit Guarantee Corporation (DICGC) scheme up to Rs. Five lakh. Refer",
    },
    { text: "www.dicgc.org.in", url: "https://www.dicgc.org.in" },
    { text: "for complete details." },
  ],
  [
    {
      text: "Your debit card provides complimentary personal accident, air accident, lost card, and purchase protection coverage upon meeting qualifying conditions. Refer to the welcome letter or emailer shared at account opening or visit",
    },
    {
      text: "https://www.idfcfirstbank.com/personal-banking/payments/cards/debit-card",
      url: "https://www.idfcfirstbank.com/personal-banking/payments/cards/debit-card",
    },
    { text: "or call 1800 10 888 for more information." },
  ],
];

export const IDFC_SAFETY_TIPS: IdfcTextRun[][] = [
  [
    {
      text: "Do not use any ATM if unfamiliar attachments or signs of tampering appear on the machine.",
    },
  ],
  [
    {
      text: "Never sign blank cheques; sign cheques only after filling in all payee and amount fields.",
    },
  ],
  [
    {
      text: "Never share card numbers, PINs, CVVs, OTPs, net banking User IDs, passwords, or URNs with anyone over the phone, even if the caller claims to represent the bank, as doing so risks account fraud.",
    },
  ],
];

export const IDFC_CONTACT_RUNS: IdfcTextRun[] = [
  { text: "Reach our Bank on Call at 1800 10 888 or" },
  { text: "banker@idfcfirstbank.com", url: "mailto:banker@idfcfirstbank.com" },
];

export const IDFC_GRIEVANCE_PRIMARY_RUNS: IdfcTextRun[] = [
  {
    text: "If you remain unsatisfied with responses received from standard access channels, escalate your concern to the Nodal Officer via email -",
  },
  { text: "nodaldesk@idfcfirstbank.com", url: "mailto:nodaldesk@idfcfirstbank.com" },
  {
    text: "or call 022-41652700 between 9:30 am and 6:00 pm (Monday to Saturday, excluding 2nd and 4th Saturdays and bank holidays). For further escalation, write to",
  },
];

export const IDFC_GRIEVANCE_ESCALATION_RUNS: IdfcTextRun[] = [
  {
    text: "Principal Nodal Officer, IDFC FIRST Bank Ltd., Building No. 09, 17th floor, Gigaplex Mindspace IT-5, Airoli, Navi Mumbai - 400708, Maharashtra, India. Landmark: Near Capgemini, India. Email -",
  },
  { text: "pno@idfcfirstbank.com", url: "mailto:pno@idfcfirstbank.com" },
  { text: "or call 1800 209 9771 (24x7)." },
];
