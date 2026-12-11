"use client";

import { CheckmarkCircle02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "@/components/ui/badge";

export function FormDirtyBadge({
  isDirty,
  dirtyLabel = "Unsaved edits",
  cleanLabel = "Synced",
}: {
  isDirty: boolean;
  dirtyLabel?: string;
  cleanLabel?: string;
}): React.JSX.Element {
  return (
    <Badge variant={isDirty ? "default" : "secondary"}>
      <HugeiconsIcon
        icon={isDirty ? PencilEdit02Icon : CheckmarkCircle02Icon}
        data-icon="inline-start"
      />
      <span>{isDirty ? dirtyLabel : cleanLabel}</span>
    </Badge>
  );
}
