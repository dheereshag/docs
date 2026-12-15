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
      text: "Unless the constituent notifies the bank immediately of any discrepancy found by him in this statement, it\nwill be taken that he has found the account correct.",
    },
  ],
  [
    {
      text: "The closing balance as shown/displayed includes not only the credit balance and / or overdraft limit, but\nalso funds which are under clearing. It excludes the amount marked as lien, if any. Hence the closing\nbalance displayed may not be effective available balance, For any further clarifications, please contact\nthe Branch.",
    },
  ],
  [
    {
      text: "’Value date’ is the effective date of Credit/Debit in the account.",
    },
  ],
  [
    {
      text: "Bank does not send requests for Internet Banking Login ID, Password, Credit/Debit card numbers, Bank\naccount numbers, or other sensitive financial information by e-mail. If you do receive a message of this type\nthat appears to be from Bank or related to Bank product or Service, please do not respond. Send a copy of\nthe message and any related details to ",
    },
    { text: "banker@idfcfirstbank.com", url: "mailto:banker@idfcfirstbank.com" },
  ],
  [{ text: "This is a system generated output and requires no signature" }],
  [
    {
      text: "Your Deposit accounts are covered under deposit insurance scheme of DICGC, upto Rs. Five lakh. Refer\n",
    },
    { text: "www.dicgc.org.in", url: "https://www.dicgc.org.in" },
    { text: " for details." },
  ],
  [
    {
      text: "Your debit card offers free Personal accident, Air accident, Lost card and purchase protection cover by meeting certain\neligibility criteria. We request you to refer the welcome letter / emailer received at the time of account opening or\nvisit ",
    },
    {
      text: "https://www.idfcfirst.bank.in/personal-banking/payments/cards/debit-card",
      url: "https://www.idfcfirst.bank.in/personal-banking/payments/cards/debit-card",
    },
    { text: " or call us at 1800 10 888 to know more." },
  ],
];

export const IDFC_SAFETY_TIPS: IdfcTextRun[][] = [
  [
    {
      text: "Do not transact at ATM, if you find any suspicious device attached to the ATM machine.",
    },
  ],
  [
    {
      text: "Never sign blank cheques. Sign cheques only after filling up all details completely",
    },
  ],
  [
    {
      text: "Never share your card number, PIN, CVV, OTP, internet banking User ID, password or URN with anyone on phone, even if the\ncaller claims to be a bank employee. Sharing these details can lead fraud in your account.",
    },
  ],
];

export const IDFC_CONTACT_RUNS: IdfcTextRun[] = [
  { text: "Reach our Bank on Call at 1800 10 888 or " },
  { text: "banker@idfcfirstbank.com", url: "mailto:banker@idfcfirstbank.com" },
];

export const IDFC_GRIEVANCE_PRIMARY_RUNS: IdfcTextRun[] = [
  {
    text: "If you are not satisfied with the response received from access channels, you can escalate your concern by contacting the Nodal\nOfficer via email - ",
  },
  { text: "nodaldesk@idfcfirstbank.com", url: "mailto:nodaldesk@idfcfirstbank.com" },
  {
    text: " or call 022-41652700 between 9:30 am to 6:00 pm (Monday to Saturday, excluding\n2nd and 4th Saturdays and bank holidays). For further escalation, write in to",
  },
];

export const IDFC_GRIEVANCE_ESCALATION_RUNS: IdfcTextRun[] = [
  {
    text: "Mr. Vipul Raj, PNO, IDFC FIRST Bank Ltd. Building No. 09, 17th floor, Gigaplex Raheja Mindspace IT-5, Airoli, Navi Mumbai \u2013 400708,\nMaharashtra, India Landmark: Near Capgemini, India. Email - ",
  },
  { text: "pno@idfcfirstbank.com", url: "mailto:pno@idfcfirstbank.com" },
  { text: " or call 1800 209 9771 (24x7)." },
];
