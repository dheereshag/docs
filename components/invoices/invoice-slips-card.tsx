"use client";

import { Invoice01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PdfExportRow } from "@/components/ui/pdf-export";
import { formatInrAmount, formatUsdFromInr } from "@/lib/invoice/format";
import type { InvoiceSlipDTO } from "@/lib/types/invoice";

export function InvoiceSlipsCard({
  invoices,
  monthlyCompensationInr,
  downloadingTarget,
  onDownloadSlip,
}: {
  invoices: InvoiceSlipDTO[];
  monthlyCompensationInr: number;
  downloadingTarget: number | "all" | null;
  onDownloadSlip: (slip: InvoiceSlipDTO) => void;
}): React.JSX.Element {
  const liveAmountInr = formatInrAmount(monthlyCompensationInr);

  return (
    <Card className="lg:col-span-8">
      <CardHeader className="border-b">
        <CardTitle>Invoice Slips</CardTitle>
        <CardDescription>
          Historical FX rates and contractor payment dates (1&ndash;4 days before due date).
        </CardDescription>
      </CardHeader>
      <CardContent className="divide-y p-0">
        {invoices.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No invoice slips generated yet.
          </div>
        ) : (
          invoices.map((slip) => {
            const amountUsd = formatUsdFromInr(monthlyCompensationInr, slip.exchangeRate);

            return (
              <PdfExportRow
                key={slip.id}
                title={
                  <>
                    <span>{slip.monthLabel}</span>
                    <Badge variant="secondary" className="font-mono">
                      <HugeiconsIcon icon={Invoice01Icon} data-icon="inline-start" />
                      <span>{slip.invoiceNo}</span>
                    </Badge>
                  </>
                }
                subtitle={
                  <span className="tabular-nums">
                    Due {slip.dueDate} &bull; {liveAmountInr} &rarr; {amountUsd}
                  </span>
                }
                meta={<span className="font-mono text-xs tabular-nums">{slip.rateText}</span>}
                loading={downloadingTarget === slip.id}
                disabled={downloadingTarget !== null}
                onExport={() => onDownloadSlip(slip)}
              />
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
