import type { GeneratorFormValues } from "@/components/invoices/invoice-schedule-card";
import { formatInrAmount, formatUsdFromInr, getDefaultAnchorDate } from "@/lib/invoice/format";
import { formatTaxhoaDate } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";

export function toGeneratorDefaults(settings: InvoiceSettingsDTO): GeneratorFormValues {
  const anchor = getDefaultAnchorDate();
  return {
    id: settings.id,
    candidateId: settings.candidateId,
    slipCount: settings.slipCount,
    lastMonthYear: anchor.year,
    lastMonthMonth: anchor.month,
    lastMonthDay: anchor.day,
  };
}

export function formatAnchorDateString(year: number, month: number, day: number): string {
  const safeYear = Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : 2026;
  const safeMonth = Number.isInteger(month) && month >= 1 && month <= 12 ? month : 1;
  const maxDay = new Date(safeYear, safeMonth, 0).getDate();
  const safeDay = Number.isInteger(day) ? Math.min(Math.max(1, day), maxDay) : 1;
  return formatTaxhoaDate(new Date(safeYear, safeMonth - 1, safeDay));
}

export async function exportInvoiceSlipsPdf(params: {
  targets: InvoiceSlipDTO[];
  settings: InvoiceSettingsDTO;
  candidate: CandidateDTO;
}): Promise<string> {
  const { targets, settings, candidate } = params;
  const { buildInvoicePdf } = await import("@/lib/pdf/invoice");
  const hydratedSettings: InvoiceSettingsDTO = {
    ...settings,
    candidateId: candidate.id,
    candidate,
  };
  for (const slip of targets) {
    const hydratedSlip: InvoiceSlipDTO = {
      ...slip,
      buyer: settings.buyerCompany,
      amountInr: formatInrAmount(candidate.monthlyCompensationInr),
      amountUsd: formatUsdFromInr(candidate.monthlyCompensationInr, slip.exchangeRate),
    };
    const doc = buildInvoicePdf({ settings: hydratedSettings, slip: hydratedSlip });
    doc.save(`Invoice - ${hydratedSlip.buyer} - ${hydratedSlip.dueDateIso}.pdf`);
  }
  return targets.length === 1
    ? `Exported ${targets[0]?.monthLabel ?? "invoice"} PDF.`
    : `Exported ${targets.length} invoice PDFs.`;
}
