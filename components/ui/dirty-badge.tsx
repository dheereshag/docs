"use client";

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
    <Badge variant={isDirty ? "default" : "secondary"}>{isDirty ? dirtyLabel : cleanLabel}</Badge>
  );
}
