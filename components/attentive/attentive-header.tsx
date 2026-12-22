"use client";

import Link from "next/link";
import { Download04Icon, EyeIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function AttentiveHeader({
  candidateFullName,
  exporting,
  onExport,
}: {
  candidateFullName: string;
  exporting: boolean;
  onExport: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Attentive Offer Letter
        </h1>
        <p className="text-sm text-muted-foreground">
          2-page Employment Offer &amp; Annexure &ndash; 1 for{" "}
          <strong className="font-medium text-foreground">{candidateFullName}</strong>.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" render={<Link href="/attentive/preview" />} nativeButton={false}>
          <HugeiconsIcon icon={EyeIcon} data-icon="inline-start" />
          <span>HTML Preview</span>
        </Button>
        <Button type="button" onClick={onExport} disabled={exporting}>
          {exporting ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={Download04Icon} data-icon="inline-start" />
          )}
          <span>{exporting ? "Exporting..." : "Export PDF"}</span>
        </Button>
      </div>
    </div>
  );
}
