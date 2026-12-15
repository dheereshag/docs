"use client";

import Link from "next/link";
import {
  ArrowLeft01Icon,
  Delete02Icon,
  RefreshIcon,
  ShuffleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { PdfExportHeaderButton } from "@/components/ui/pdf-export";
import { Spinner } from "@/components/ui/spinner";
import { formatInrCurrency } from "@/lib/bank/format";

export function BankHeader({
  displayName,
  holderName,
  endingBalance,
  currency,
  activeAction,
  confirmDeleteBank,
  downloading,
  onSyncSalary,
  onGenerateRandomTxns,
  onDeleteBank,
  onBlurDelete,
  onDownloadPdf,
}: {
  displayName: string;
  holderName: string;
  endingBalance: number;
  currency: string;
  activeAction: "delete" | "txn" | "sync" | "random" | null;
  confirmDeleteBank: boolean;
  downloading: boolean;
  onSyncSalary: () => void;
  onGenerateRandomTxns: () => void;
  onDeleteBank: () => void;
  onBlurDelete: () => void;
  onDownloadPdf: () => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="xs" render={<Link href="/banks" />} nativeButton={false}>
            <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-start" />
            <span>Banks</span>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">{displayName}</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Holder: <strong className="font-medium text-foreground">{holderName}</strong> &middot;
          Ending Balance:{" "}
          <span className="font-mono font-medium text-foreground tabular-nums">
            {formatInrCurrency(endingBalance, currency)}
          </span>
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onSyncSalary}
          disabled={activeAction === "sync" || activeAction === "random" || downloading}
        >
          {activeAction === "sync" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
          )}
          <span>{activeAction === "sync" ? "Syncing Salary..." : "Sync Salary"}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onGenerateRandomTxns}
          disabled={activeAction === "random" || activeAction === "sync" || downloading}
        >
          {activeAction === "random" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={ShuffleIcon} data-icon="inline-start" />
          )}
          <span>{activeAction === "random" ? "Generating..." : "Random Txns"}</span>
        </Button>
        <Button
          type="button"
          variant={confirmDeleteBank ? "destructive" : "outline"}
          onClick={onDeleteBank}
          disabled={activeAction === "delete"}
          onBlur={onBlurDelete}
        >
          {activeAction === "delete" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={Delete02Icon} data-icon="inline-start" />
          )}
          <span>
            {activeAction === "delete"
              ? "Deleting..."
              : confirmDeleteBank
                ? "Confirm Delete"
                : "Delete Bank"}
          </span>
        </Button>
        <PdfExportHeaderButton loading={downloading} onClick={onDownloadPdf} />
      </div>
    </div>
  );
}
