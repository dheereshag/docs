"use client";

import { PdfExportHeaderButton } from "@/components/ui/pdf-export";

export function TaxhoaHeader({
  candidateFullName,
  letterCount,
  downloadingAll,
  downloadingAny,
  onExportAll,
}: {
  candidateFullName: string;
  letterCount: number;
  downloadingAll: boolean;
  downloadingAny: boolean;
  onExportAll: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">TaxHoa HR Letters</h1>
        <p className="text-sm text-muted-foreground">
          Offer, Experience, and Relieving letters for{" "}
          <strong className="font-medium text-foreground">{candidateFullName}</strong>.
        </p>
      </div>

      <PdfExportHeaderButton
        count={letterCount}
        loading={downloadingAll}
        disabled={downloadingAny || letterCount === 0}
        onClick={onExportAll}
      />
    </div>
  );
}
