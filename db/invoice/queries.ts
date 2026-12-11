import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import type { InvoiceRow } from "./schema";
import { INVOICE_FIXED } from "@/lib/invoice/constants";
import { formatInrAmount, formatRateText, formatUsdFromInr } from "@/lib/invoice/format";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";

function toInvoiceDto(row: InvoiceRow, monthlyAmountInr: number): InvoiceSlipDTO {
  return {
    ...row,
    buyer: INVOICE_FIXED.buyerCompany,
    amountInr: formatInrAmount(monthlyAmountInr),
    rateText: formatRateText(row.exchangeRate),
    amountUsd: formatUsdFromInr(monthlyAmountInr, row.exchangeRate),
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
        slips: { orderBy: { sortOrder: "asc", id: "asc" } },
      },
    })
    .sync();

  if (!row?.candidate) {
    throw new Error("Invoice settings missing. Run `pnpm run db:seed`.");
  }

  const { slips, candidate, ...settingsFields } = row;
  return {
    settings: {
      ...INVOICE_FIXED,
      ...settingsFields,
      candidate: toCandidateDto(candidate),
    },
    invoices: slips.map((slip) => toInvoiceDto(slip, candidate.monthlyCompensationInr)),
  };
}
