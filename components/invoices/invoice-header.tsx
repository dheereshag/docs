"use client";

import { RefreshIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { PdfExportHeaderButton } from "@/components/ui/pdf-export";
import { Spinner } from "@/components/ui/spinner";

export function InvoiceHeader({
  candidateFullName,
  slipCount,
  syncingFx,
  downloadingAll,
  downloadingAny,
  onSyncFx,
  onExportAll,
}: {
  candidateFullName: string;
  slipCount: number;
  syncingFx: boolean;
  downloadingAll: boolean;
  downloadingAny: boolean;
  onSyncFx: () => void;
  onExportAll: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Monthly Invoices</h1>
        <p className="text-sm text-muted-foreground">
          Recurring contractor schedule and FX-converted PDF slips for{" "}
          <strong className="font-medium text-foreground">{candidateFullName}</strong>.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={onSyncFx} disabled={syncingFx}>
          {syncingFx ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
          )}
          <span>{syncingFx ? "Syncing FX..." : "Sync FX Rates"}</span>
        </Button>
        <PdfExportHeaderButton
          count={slipCount}
          loading={downloadingAll}
          disabled={downloadingAny || slipCount === 0}
          onClick={onExportAll}
        />
      </div>
    </div>
  );
}
