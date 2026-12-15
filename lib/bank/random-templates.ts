export const IDFC_DEBIT_TEMPLATES: Array<{
  party: string;
  amounts: number[];
  channel: "CRED" | "Pay request" | "UPI";
}> = [
  { party: "MANORMA /HDFC/7455021", amounts: [450, 1250, 2400, 3500], channel: "CRED" },
  { party: "MANORMA /7455021", amounts: [320, 850, 1500, 2200], channel: "Pay request" },
  { party: "SWIGGY /ICIC/4412098", amounts: [285, 420, 610, 890], channel: "CRED" },
  { party: "ZOMATO /ICIC/8821041", amounts: [240, 390, 540, 780], channel: "UPI" },
  { party: "ZEPTO /YESB/1940213", amounts: [345, 580, 920, 1340], channel: "UPI" },
  { party: "BLINKIT /HDFC/6621094", amounts: [410, 760, 1180, 1650], channel: "CRED" },
  { party: "AIRTEL BILL /ICIC/5528190", amounts: [499, 799, 999], channel: "CRED" },
  { party: "UBER INDIA /AXIS/9910234", amounts: [215, 360, 520, 690], channel: "UPI" },
  { party: "CRED CLUB /HDFC/7712940", amounts: [12500, 18400, 24500, 32000], channel: "CRED" },
  { party: "SANTOSH SAHU /YESB/6073343", amounts: [15000, 22000, 25000], channel: "Pay request" },
];

export const IDFC_CREDIT_TEMPLATES: Array<{
  party: string;
  amounts: number[];
}> = [
  { party: "MANORMA /HDFC/7455021", amounts: [500, 1200, 2500, 4000] },
  { party: "ARUN AGARWAL /SBIN/8821045", amounts: [1500, 3000, 5000] },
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
    detailsPrefix: "YESB0YBLUPI/Mr\nSANTOSHSAH /XXXXX\n/q607334392@ybl\n/UPI/",
    detailsSuffix: "/Paid\nvia SuperMoney",
    amounts: [15000, 20000, 25000],
  },
  {
    detailsPrefix: "AIRTEL001/AIRTEL BILL\n/XXXXX51139/airtelpayment\n@icici/UPI/",
    detailsSuffix: "\n/Paid via SuperMoney",
    amounts: [499, 799],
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
