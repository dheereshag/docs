import { format, isValid, parse } from "date-fns";
import { parseBankTxnDate } from "@/lib/bank/format";
import { pad2 } from "@/lib/utils";

export interface GeneratedRandomBankTransaction {
  txnDate: string;
  details: string;
  debit: number;
  credit: number;
}

const IDFC_DEBIT_TEMPLATES: Array<{
  party: string;
  amounts: number[];
  channel: "CRED" | "Pay request" | "UPI";
}> = [
  {
    party: "MANORMA /HDFC/7455021",
    amounts: [450, 1250, 2400, 3500],
    channel: "CRED",
  },
  {
    party: "MANORMA /7455021",
    amounts: [320, 850, 1500, 2200],
    channel: "Pay request",
  },
  {
    party: "SWIGGY /ICIC/4412098",
    amounts: [285, 420, 610, 890],
    channel: "CRED",
  },
  {
    party: "ZOMATO /ICIC/8821041",
    amounts: [240, 390, 540, 780],
    channel: "UPI",
  },
  {
    party: "ZEPTO /YESB/1940213",
    amounts: [345, 580, 920, 1340],
    channel: "UPI",
  },
  {
    party: "BLINKIT /HDFC/6621094",
    amounts: [410, 760, 1180, 1650],
    channel: "CRED",
  },
  {
    party: "AIRTEL BILL /ICIC/5528190",
    amounts: [499, 799, 999],
    channel: "CRED",
  },
  {
    party: "UBER INDIA /AXIS/9910234",
    amounts: [215, 360, 520, 690],
    channel: "UPI",
  },
  {
    party: "CRED CLUB /HDFC/7712940",
    amounts: [12500, 18400, 24500, 32000],
    channel: "CRED",
  },
  {
    party: "SANTOSH SAHU /YESB/6073343",
    amounts: [15000, 22000, 25000],
    channel: "Pay request",
  },
];

const IDFC_CREDIT_TEMPLATES: Array<{
  party: string;
  amounts: number[];
}> = [
  {
    party: "MANORMA /HDFC/7455021",
    amounts: [500, 1200, 2500, 4000],
  },
  {
    party: "ARUN AGARWAL /SBIN/8821045",
    amounts: [1500, 3000, 5000],
  },
];

const DEFAULT_DEBIT_TEMPLATES: Array<{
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

function createRng(seed?: number | string | null): () => number {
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

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}

function buildUtr(rng: () => number): string {
  const prefix = String(630000 + Math.floor(rng() * 50000));
  const suffix = String(100000 + Math.floor(rng() * 900000));
  return `${prefix}${suffix}`;
}

function parseMonthAnchors(
  dates: string[],
  fallbackToday: Date,
): Array<{ year: number; month: number; maxDay: number }> {
  const monthMap = new Map<string, { year: number; month: number; maxDay: number }>();

  for (const raw of dates) {
    let parsed = parseBankTxnDate(raw);
    if (!parsed) {
      const slash = parse(raw.trim(), "dd/MM/yyyy", new Date());
      if (isValid(slash)) parsed = slash;
    }
    if (!parsed) continue;
    const year = parsed.getFullYear();
    const month = parsed.getMonth() + 1;
    const key = `${year}-${pad2(month)}`;
    const daysInMonth = new Date(year, month, 0).getDate();
    const maxDay =
      year === fallbackToday.getFullYear() && month === fallbackToday.getMonth() + 1
        ? Math.min(daysInMonth, fallbackToday.getDate())
        : daysInMonth;
    monthMap.set(key, { year, month, maxDay });
  }

  if (monthMap.size === 0) {
    const prev = new Date(fallbackToday.getFullYear(), fallbackToday.getMonth() - 1, 1);
    const curr = new Date(fallbackToday.getFullYear(), fallbackToday.getMonth(), 1);
    for (const d of [prev, curr]) {
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const daysInMonth = new Date(year, month, 0).getDate();
      const maxDay =
        year === fallbackToday.getFullYear() && month === fallbackToday.getMonth() + 1
          ? Math.min(daysInMonth, fallbackToday.getDate())
          : daysInMonth;
      monthMap.set(`${year}-${pad2(month)}`, { year, month, maxDay });
    }
  }

  return [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
}

/**
 * Generates realistic non-salary UPI debit/credit transactions matching bank narration
 * conventions across active statement months while ensuring balance stays positive.
 */
export function generateRandomBankTransactions(params: {
  bankSlug: string;
  openingBalance: number;
  invoiceDates: string[];
  existingSalaryTxns: Array<{ txnDate: string; credit: number }>;
  seed?: number | string | null;
  today?: Date;
}): GeneratedRandomBankTransaction[] {
  const {
    bankSlug,
    openingBalance,
    invoiceDates,
    existingSalaryTxns,
    seed = null,
    today = new Date(),
  } = params;

  const rng = createRng(seed);
  const allMonthDates = [...invoiceDates, ...existingSalaryTxns.map((s) => s.txnDate)];
  const months = parseMonthAnchors(allMonthDates, today);

  const candidatesList: Array<GeneratedRandomBankTransaction & { time: number }> = [];

  for (const m of months) {
    const txnsInMonth = 6 + Math.floor(rng() * 3); // 6-8 txns per month -> ~14-16 total across 2 months
    const usableMaxDay = Math.max(2, m.maxDay);

    for (let i = 0; i < txnsInMonth; i++) {
      const day = 1 + Math.floor(rng() * usableMaxDay);
      const dt = new Date(m.year, m.month - 1, day);
      const txnDate = format(dt, "dd MMM yyyy");
      const utr = buildUtr(rng);
      const isCredit = rng() < 0.25;

      if (bankSlug === "idfc") {
        if (isCredit) {
          const tpl = pick(IDFC_CREDIT_TEMPLATES, rng);
          candidatesList.push({
            txnDate,
            details: `UPI/CR/${utr}/${tpl.party}/Sent using Paytm UPI`,
            debit: 0,
            credit: pick(tpl.amounts, rng),
            time: dt.getTime(),
          });
        } else {
          const tpl = pick(IDFC_DEBIT_TEMPLATES, rng);
          const suffix =
            tpl.channel === "CRED"
              ? "Paid via CRED"
              : tpl.channel === "Pay request"
                ? "Pay request"
                : "Paid via Paytm UPI";
          candidatesList.push({
            txnDate,
            details: `UPI/DR/${utr}/${tpl.party}/${suffix}`,
            debit: pick(tpl.amounts, rng),
            credit: 0,
            time: dt.getTime(),
          });
        }
      } else {
        const tpl = pick(DEFAULT_DEBIT_TEMPLATES, rng);
        candidatesList.push({
          txnDate,
          details: `${tpl.detailsPrefix}${utr}${tpl.detailsSuffix}`,
          debit: pick(tpl.amounts, rng),
          credit: 0,
          time: dt.getTime(),
        });
      }
    }
  }

  // Merge salary events to keep running balance strictly positive (>= 2500)
  type TimelineEvent =
    | { kind: "salary"; time: number; credit: number }
    | { kind: "random"; idx: number; time: number; debit: number; credit: number };

  const events: TimelineEvent[] = [];
  for (const s of existingSalaryTxns) {
    const d = parseBankTxnDate(s.txnDate);
    if (d) {
      events.push({ kind: "salary", time: d.getTime(), credit: s.credit });
    }
  }
  candidatesList.forEach((c, idx) => {
    events.push({ kind: "random", idx, time: c.time, debit: c.debit, credit: c.credit });
  });
  events.sort((a, b) => a.time - b.time);

  let balance = openingBalance;
  const accepted: Array<GeneratedRandomBankTransaction & { time: number }> = [];

  for (const ev of events) {
    if (ev.kind === "salary") {
      balance += ev.credit;
      continue;
    }
    const candidate = candidatesList[ev.idx]!;
    if (candidate.credit > 0) {
      balance += candidate.credit;
      accepted.push(candidate);
    } else if (balance - candidate.debit >= 2500) {
      balance -= candidate.debit;
      accepted.push(candidate);
    } else {
      // Scale debit to an affordable UPI expense so balance remains healthy
      const affordableDebit = pick([185, 290, 450, 720], rng);
      if (balance - affordableDebit >= 500) {
        balance -= affordableDebit;
        accepted.push({ ...candidate, debit: affordableDebit });
      }
    }
  }

  return accepted
    .sort((a, b) => a.time - b.time)
    .map(({ txnDate, details, debit, credit }) => ({ txnDate, details, debit, credit }));
}
