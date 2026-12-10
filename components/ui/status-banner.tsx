"use client";

import { AlertCircleIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function StatusBanner({
  errorMsg,
  statusMsg,
}: {
  errorMsg?: string | null;
  statusMsg?: string | null;
}): React.JSX.Element | null {
  if (!errorMsg && !statusMsg) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {errorMsg ? (
        <Alert variant="destructive">
          <HugeiconsIcon icon={AlertCircleIcon} />
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      ) : null}
      {statusMsg ? (
        <Alert role="status" aria-live="polite">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} className="text-primary" />
          <AlertDescription className="text-foreground">{statusMsg}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
