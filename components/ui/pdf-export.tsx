"use client";

import type * as React from "react";
import { Download01Icon, Download04Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function PdfExportHeaderButton({
  count,
  loading,
  disabled,
  onClick,
}: {
  count?: number;
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void;
}): React.JSX.Element {
  const isBatch = typeof count === "number";
  return (
    <Button type="button" onClick={onClick} disabled={disabled || loading}>
      {loading ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <HugeiconsIcon icon={isBatch ? Download04Icon : Download01Icon} data-icon="inline-start" />
      )}
      <span>
        {loading
          ? isBatch
            ? "Exporting PDFs..."
            : "Exporting PDF..."
          : isBatch
            ? `Export All PDFs (${count})`
            : "Export PDF"}
      </span>
    </Button>
  );
}

export function PdfExportButton({
  loading,
  disabled,
  onClick,
}: {
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void;
}): React.JSX.Element {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
      )}
      <span>{loading ? "Exporting..." : "Export PDF"}</span>
    </Button>
  );
}

export function PdfExportRow({
  title,
  subtitle,
  meta,
  extraActions,
  loading,
  disabled,
  onExport,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  extraActions?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  onExport: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/25 p-3.5 transition-colors hover:bg-muted/45 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
          {title}
        </div>
        {subtitle ? <div className="mt-1 text-xs text-muted-foreground">{subtitle}</div> : null}
        {meta ? <div className="mt-1 text-xs text-muted-foreground">{meta}</div> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {extraActions}
        <PdfExportButton loading={loading} disabled={disabled} onClick={onExport} />
      </div>
    </div>
  );
}
