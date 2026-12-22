"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PdfExportRow } from "@/components/ui/pdf-export";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIndianNumber } from "@/lib/attentive/format";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";

export function AttentiveExportsCard({
  liveData,
  exporting,
  onExport,
}: {
  liveData: AttentiveSettingsDTO;
  exporting: boolean;
  onExport: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6 lg:col-span-7">
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-lg font-semibold tracking-tight">PDF Export</CardTitle>
          <CardDescription>
            2-page Employment Offer &amp; Annexure &ndash; 1 for {liveData.candidate.fullName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <PdfExportRow
            title="Attentive Employment Offer"
            subtitle={`Ref ${liveData.referenceNo} \u2022 ${liveData.offerDateFormatted} \u2022 Joins ${liveData.joiningDateFormatted}`}
            loading={exporting}
            disabled={exporting}
            onExport={onExport}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-base font-semibold tracking-tight">
            Annexure &ndash; 1 Live Breakdown
          </CardTitle>
          <CardDescription>
            Total Compensation:{" "}
            <strong className="font-semibold text-foreground">
              INR {formatIndianNumber(liveData.annexure.totalCompensation.annual)}
            </strong>{" "}
            / yr (Fixed INR {liveData.annualFixedCtcFormatted} + Variable INR{" "}
            {liveData.performanceBonusFormatted})
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Component</TableHead>
                <TableHead className="text-right">Annual (INR)</TableHead>
                <TableHead className="text-right">Monthly (INR)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {liveData.annexureRows
                .filter((row) => row.variant !== "header" && row.variant !== "section")
                .map((row) => {
                  const isStrong = row.variant === "total" || row.variant === "subtotal";
                  return (
                    <TableRow
                      key={row.label}
                      className={row.variant === "total" ? "bg-muted/50 font-semibold" : undefined}
                    >
                      <TableCell className={isStrong ? "font-medium" : undefined}>
                        {row.label}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.annual === null ? "-" : formatIndianNumber(row.annual)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.monthly === null ? "-" : formatIndianNumber(row.monthly)}
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
