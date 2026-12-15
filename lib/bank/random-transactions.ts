import { format } from "date-fns";
import { parseBankTxnDate } from "@/lib/bank/format";
import { resolveUncoveredMonths } from "@/lib/bank/random-months";
import {
  buildRandomUtr,
  createRng,
  DEFAULT_DEBIT_TEMPLATES,
  IDFC_CREDIT_TEMPLATES,
  IDFC_DEBIT_TEMPLATES,
  pickRandom,
} from "@/lib/bank/random-templates";
import type { StatementPeriodRange } from "@/lib/types/bank";

export interface GeneratedRandomBankTransaction {
  txnDate: string;
  details: string;
  debit: number;
  credit: number;
}

export interface RandomTxnGeneratorInput {
  bankSlug: string;
  openingBalance: number;
  invoiceDates: string[];
  existingTransactions?: Array<{
    txnDate: string;
    debit: number;
    credit: number;
    isSalary?: boolean;
  }>;
  existingSalaryTxns?: Array<{ txnDate: string; credit: number }>;
  periodRange?: StatementPeriodRange;
  accountOpeningDate?: string;
  seed?: number | string | null;
  today?: Date;
}

/**
 * Generates realistic non-salary UPI debit/credit transactions ONLY for months not
 * already covered by existing non-salary transactions, preserving all prior history.
 */
export function generateRandomBankTransactions(
  input: RandomTxnGeneratorInput,
): GeneratedRandomBankTransaction[] {
  const {
    bankSlug,
    openingBalance,
    invoiceDates,
    existingTransactions: rawExisting,
    existingSalaryTxns = [],
    periodRange,
    accountOpeningDate,
    seed = null,
    today = new Date(),
  } = input;

  const existingTransactions =
    rawExisting ??
    existingSalaryTxns.map((s) => ({
      txnDate: s.txnDate,
      debit: 0,
      credit: s.credit,
      isSalary: true,
    }));

  const targetMonths = resolveUncoveredMonths({
    invoiceDates,
    existingTransactions,
    periodRange,
    accountOpeningDate,
    today,
  });

  if (targetMonths.length === 0) return [];

  const rng = createRng(seed);
  const drafts: Array<GeneratedRandomBankTransaction & { time: number }> = [];

  for (const m of targetMonths) {
    const span = Math.max(1, m.maxDay - m.minDay + 1);
    const txnsInMonth = span >= 10 ? 9 + Math.floor(rng() * 4) : Math.max(2, Math.min(4, span));

    for (let i = 0; i < txnsInMonth; i++) {
      const day = m.minDay + Math.floor(rng() * span);
      const dt = new Date(m.year, m.month - 1, day);
      const txnDate = format(dt, "dd MMM yyyy");
      const utr = buildRandomUtr(rng);
      const isCredit = rng() < 0.25;

      if (bankSlug === "idfc") {
        if (isCredit) {
          const tpl = pickRandom(IDFC_CREDIT_TEMPLATES, rng);
          drafts.push({
            txnDate,
            details: `UPI/CR/${utr}/${tpl.party}/Sent using Paytm UPI`,
            debit: 0,
            credit: pickRandom(tpl.amounts, rng),
            time: dt.getTime(),
          });
        } else {
          const tpl = pickRandom(IDFC_DEBIT_TEMPLATES, rng);
          const suffix =
            tpl.channel === "CRED"
              ? "Paid via CRED"
              : tpl.channel === "Pay request"
                ? "Pay request"
                : "Paid via Paytm UPI";
          drafts.push({
            txnDate,
            details: `UPI/DR/${utr}/${tpl.party}/${suffix}`,
            debit: pickRandom(tpl.amounts, rng),
            credit: 0,
            time: dt.getTime(),
          });
        }
      } else {
        const tpl = pickRandom(DEFAULT_DEBIT_TEMPLATES, rng);
        drafts.push({
          txnDate,
          details: `${tpl.detailsPrefix}${utr}${tpl.detailsSuffix}`,
          debit: pickRandom(tpl.amounts, rng),
          credit: 0,
          time: dt.getTime(),
        });
      }
    }
  }

  type TimelineEvent =
    | { kind: "existing"; time: number; debit: number; credit: number }
    | { kind: "draft"; idx: number; time: number };

  const events: TimelineEvent[] = [];
  for (const ex of existingTransactions) {
    const d = parseBankTxnDate(ex.txnDate);
    if (d) events.push({ kind: "existing", time: d.getTime(), debit: ex.debit, credit: ex.credit });
  }
  drafts.forEach((d, idx) => events.push({ kind: "draft", idx, time: d.time }));
  events.sort((a, b) => a.time - b.time);

  let balance = openingBalance;
  const accepted: Array<GeneratedRandomBankTransaction & { time: number }> = [];

  for (const ev of events) {
    if (ev.kind === "existing") {
      balance += ev.credit - ev.debit;
      continue;
    }
    const candidate = drafts[ev.idx]!;
    if (candidate.credit > 0) {
      balance += candidate.credit;
      accepted.push(candidate);
    } else if (balance - candidate.debit >= 2500) {
      balance -= candidate.debit;
      accepted.push(candidate);
    } else {
      const affordable = pickRandom([185, 290, 450, 720], rng);
      if (balance - affordable >= 500) {
        balance -= affordable;
        accepted.push({ ...candidate, debit: affordable });
      }
    }
  }

  return accepted
    .sort((a, b) => a.time - b.time)
    .map(({ txnDate, details, debit, credit }) => ({ txnDate, details, debit, credit }));
}
