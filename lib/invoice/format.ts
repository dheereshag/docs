import type { GeneratedSlipDraft, SlipGeneratorInput } from "@/lib/types/invoice";
import { pad2 } from "@/lib/utils";

export function formatInrAmount(amount: number): string {
  return `${Number(amount).toLocaleString("en-IN")} INR`;
}

export function formatRateText(rate: number): string {
  return `1 USD = ${Number(rate).toFixed(5)} INR`;
}

export function formatUsdFromInr(inrAmount: number, rate: number): string {
  const safeRate = rate > 0 ? rate : 1;
  const usd = inrAmount / safeRate;
  return `${usd.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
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
    prefix,
    baseInvoiceNumber,
    minStep,
    maxStep,
    buyer,
    fallbackExchangeRate,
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
      paymentDate: `${dayPad}/${mPad}/${y}`,
      dueDateIso: `${y}-${mPad}-${dayPad}`,
      exchangeRate: fallbackExchangeRate,
      metadataDateIso: new Date(Date.UTC(y, m, 9, 1, 22, 31)).toISOString(),
    });
  }

  return slips;
}

export async function fetchHistoricalExchangeRate(
  dateStr: string,
  fallbackRate = 82.15,
): Promise<number> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(`https://api.frankfurter.dev/v1/${dateStr}?base=USD&symbols=INR`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (response.ok) {
      const data = (await response.json()) as { rates?: { INR?: number } };
      if (data?.rates?.INR) {
        return Number(data.rates.INR);
      }
    }
  } catch {
    // Gracefully fall back when offline or timed out
  }
  return fallbackRate;
}
