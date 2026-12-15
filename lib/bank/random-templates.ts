export const IDFC_DEBIT_TEMPLATES: Array<{
  party: string;
  amounts: number[];
  channel: "CRED" | "Pay request" | "UPI";
}> = [
  { party: "MANORMA/HDFC/7455021", amounts: [450, 1250, 2400, 3500], channel: "CRED" },
  { party: "MANORMA/7455021", amounts: [320, 850, 1500, 2200], channel: "Pay request" },
  { party: "SWIGGY/ICIC/4412098", amounts: [285, 420, 610, 890], channel: "CRED" },
  { party: "ZOMATO/ICIC/8821041", amounts: [240, 390, 540, 780], channel: "UPI" },
  { party: "ZEPTO/YESB/1940213", amounts: [345, 580, 920, 1340], channel: "UPI" },
  { party: "BLINKIT/HDFC/6621094", amounts: [410, 760, 1180, 1650], channel: "CRED" },
  { party: "UBER INDIA/AXIS/9910234", amounts: [215, 360, 520, 690], channel: "UPI" },
  { party: "CRED CLUB/HDFC/7712940", amounts: [12500, 18400, 24500, 32000], channel: "CRED" },
  {
    party: "MANORMA AGARWAL/HDFC/7455021",
    amounts: [15000, 22000, 25000],
    channel: "Pay request",
  },
  { party: "AMAZON PAY/ICIC/3349120", amounts: [649, 1299, 2450, 3890], channel: "UPI" },
  { party: "FLIPKART/AXIS/7812034", amounts: [799, 1499, 2790, 4200], channel: "UPI" },
  { party: "BIGBASKET/HDFC/5521098", amounts: [890, 1420, 2150, 2980], channel: "CRED" },
  { party: "IRCTC/SBIN/4419082", amounts: [480, 960, 1450, 2240], channel: "UPI" },
  { party: "APOLLO PHARMACY/ICIC/6120943", amounts: [310, 620, 980, 1450], channel: "UPI" },
];

export const IDFC_CREDIT_TEMPLATES: Array<{
  party: string;
  amounts: number[];
}> = [
  { party: "MANORMA/HDFC/7455021", amounts: [500, 1200, 2500, 4000] },
  { party: "ARUN AGARWAL/SBIN/8821045", amounts: [1500, 3000, 5000] },
];

export const DEFAULT_DEBIT_TEMPLATES: Array<{
  detailsPrefix: string;
  detailsSuffix: string;
  amounts: number[];
}> = [
  {
    detailsPrefix: "PYTM0123456/SWIGGY\n/XXXXX89123/swiggy@icici\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [240, 320, 480, 650],
  },
  {
    detailsPrefix: "PYTM0123456/ZEPTO\n/XXXXX31920/zepto@icici\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [185, 310, 540, 820],
  },
  {
    detailsPrefix: "HDFC0000001/MANORMA\nAGARWAL /XXXXX\n/7455021@hdfcbank\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [15000, 20000, 25000],
  },
  {
    detailsPrefix: "ICIC0DC0099/AMAZON PAY\n/XXXXX33491/amazonpay@icici\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [649, 1299, 2450],
  },
  {
    detailsPrefix: "UTIB0000100/FLIPKART\n/XXXXX78120/flipkart@axisbank\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [799, 1499, 2790],
  },
  {
    detailsPrefix: "HDFC0000240/BIGBASKET\n/XXXXX55210/bigbasket@hdfcbank\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [890, 1420, 2150],
  },
  {
    detailsPrefix: "SBIN0001234/IRCTC\n/XXXXX44190/irctc@sbi\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [480, 960, 1450],
  },
  {
    detailsPrefix: "ICIC0000106/APOLLO PHARMACY\n/XXXXX61209/apollopharmacy@icici\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [310, 620, 980],
  },
];

export function createRng(seed?: number | string | null): () => number {
  if (seed === null || seed === undefined) {
    return Math.random;
  }
  let state =
    typeof seed === "string"
      ? Array.from(seed).reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
      : seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

export function buildRandomUtr(rng: () => number): string {
  const prefix = String(630000 + Math.floor(rng() * 50000));
  const suffix = String(100000 + Math.floor(rng() * 900000));
  return `${prefix}${suffix}`;
}
