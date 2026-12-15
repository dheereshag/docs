import { DEFAULT_OFFLINE_SEED_RATE, INVOICE_FIXED } from "@/lib/invoice/constants";
import type { GeneratedSlipDraft, SlipGeneratorInput } from "@/lib/types/invoice";
import { pad2 } from "@/lib/utils";

export { fetchHistoricalExchangeRate } from "./fx";

/**
 * Returns the 5th of the current month when `today` is the 5th or later,
 * otherwise the 5th of the previous month.
 */
export function getDefaultAnchorDate(today: Date = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  if (today.getDate() >= 5) {
    return {
      year: today.getFullYear(),
      month: today.getMonth() + 1,
      day: 5,
    };
  }
  const prevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  return {
    year: prevMonth.getFullYear(),
    month: prevMonth.getMonth() + 1,
    day: 5,
  };
}

export function formatInrAmount(amount: number): string {
  return `${Number(amount).toLocaleString("en-IN")} INR`;
}

export function formatInvoicePdfInrAmount(amount: number): string {
  return `${Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} INR`;
}

export function formatRateText(rate: number): string {
  return `1 USD = ${Number(rate).toFixed(6)} INR`;
}

export function computeUsdAmount(inrAmount: number, rate: number): number {
  const safeRate = rate > 0 ? rate : 1;
  return Number((inrAmount / safeRate).toFixed(2));
}

export function formatUsdAmount(usdAmount: number): string {
  return `${Number(usdAmount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
}

export function formatUsdFromInr(inrAmount: number, rate: number): string {
  const safeRate = rate > 0 ? rate : 1;
  const usd = inrAmount / safeRate;
  return formatUsdAmount(usd);
}

export function computeNextBaseInvoiceNumber(
  lastInvoiceNo?: string | null,
  randomFn: () => number = Math.random,
): number {
  const { minStep, maxStep, defaultBaseInvoiceNumber } = INVOICE_FIXED;
  if (!lastInvoiceNo) {
    return defaultBaseInvoiceNumber;
  }
  const match = lastInvoiceNo.trim().match(/(\d+)$/);
  if (!match) {
    return defaultBaseInvoiceNumber;
  }
  const lastNum = Number.parseInt(match[1], 10);
  if (!Number.isFinite(lastNum) || lastNum <= 0) {
    return defaultBaseInvoiceNumber;
  }
  const step = Math.floor(randomFn() * (maxStep - minStep + 1)) + minStep;
  return lastNum + step;
}

function createSeededRng(seed?: number | string | null): () => number {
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

export function generateInvoiceSlipsDraft(input: SlipGeneratorInput): GeneratedSlipDraft[] {
  const {
    count,
    endYear,
    endMonth,
    dueDay,
    monthlyAmountInr = 92000,
    prefix = INVOICE_FIXED.prefix,
    baseInvoiceNumber = INVOICE_FIXED.defaultBaseInvoiceNumber,
    minStep = INVOICE_FIXED.minStep,
    maxStep = INVOICE_FIXED.maxStep,
    buyer = INVOICE_FIXED.buyerCompany,
    defaultExchangeRate = DEFAULT_OFFLINE_SEED_RATE,
    seed = "docs-ssot",
  } = input;

  if (count <= 0) {
    return [];
  }

  const rng = createSeededRng(seed);
  const invoiceNumbers = [baseInvoiceNumber];
  for (let idx = 1; idx < count; idx++) {
    const step = Math.floor(rng() * (maxStep - minStep + 1)) + minStep;
    invoiceNumbers.push(invoiceNumbers[idx - 1] - step);
  }
  invoiceNumbers.reverse();

  const slips: GeneratedSlipDraft[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(endYear, endMonth - 1 - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const mPad = pad2(m);
    const daysInMonth = new Date(y, m, 0).getDate();
    const clampedDay = Math.min(Math.max(1, dueDay), daysInMonth);
    const dayPad = pad2(clampedDay);
    const monthName = d.toLocaleString("en-US", { month: "long" });

    const prevDate = new Date(y, m - 2, 28);
    const prevY = prevDate.getFullYear();
    const prevMPad = pad2(prevDate.getMonth() + 1);

    const sortOrder = count - 1 - i;
    slips.push({
      sortOrder,
      invoiceNo: `${prefix}${invoiceNumbers[sortOrder]}`,
      monthLabel: `${monthName} ${y}`,
      buyer,
      issueDate: `28/${prevMPad}/${prevY}`,
      dueDate: `${dayPad}/${mPad}/${y}`,
      dueDateIso: `${y}-${mPad}-${dayPad}`,
      exchangeRate: defaultExchangeRate,
      amountInr: monthlyAmountInr,
      amountUsd: computeUsdAmount(monthlyAmountInr, defaultExchangeRate),
      metadataDateIso: new Date(Date.UTC(y, m, 9, 1, 22, 31)).toISOString(),
    });
  }

  return slips;
}
