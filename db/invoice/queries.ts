import { and, desc, eq, lte } from "drizzle-orm";
import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import { invoices, type InvoiceRow } from "./schema";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import { formatInrAmount, formatRateText, formatUsdAmount } from "@/lib/invoice/format";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";
import { pad2 } from "@/lib/utils";

function toInvoiceDto(row: InvoiceRow): InvoiceSlipDTO {
  return {
    ...row,
    buyer: INVOICE_FIXED.buyerCompany,
    amountInr: formatInrAmount(row.amountInr),
    rateText: formatRateText(row.exchangeRate),
    amountUsd: formatUsdAmount(row.amountUsd),
  };
}

export function getInvoicesData(db: StudioDbClient = getStudioDb()): {
  settings: InvoiceSettingsDTO;
  invoices: InvoiceSlipDTO[];
} {
  const row = db.query.invoiceSettings
    .findFirst({
      with: {
        candidate: true,
      },
    })
    .sync();

  if (!row?.candidate) {
    throw new Error("Invoice settings missing. Run `pnpm run db:seed`.");
  }

  const endOfAnchorMonthIso = `${row.lastMonthYear}-${pad2(row.lastMonthMonth)}-31`;
  const activeSlips = db
    .select()
    .from(invoices)
    .where(
      and(eq(invoices.candidateId, row.candidateId), lte(invoices.dueDateIso, endOfAnchorMonthIso)),
    )
    .orderBy(desc(invoices.dueDateIso), desc(invoices.id))
    .limit(row.slipCount)
    .all()
    .reverse();

  const { candidate, ...settingsFields } = row;
  return {
    settings: {
      ...INVOICE_FIXED,
      ...settingsFields,
      candidate: toCandidateDto(candidate),
    },
    invoices: activeSlips.map(toInvoiceDto),
  };
}
