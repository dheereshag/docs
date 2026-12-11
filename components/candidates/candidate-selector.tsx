"use client";

import { useMemo, useState } from "react";
import {
  PencilEdit02Icon,
  PlusSignIcon,
  User02Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CandidateFormModal } from "@/components/candidates/candidate-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCandidateCityStatePin } from "@/lib/candidates/format";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";

export function CandidateSelector({
  candidates,
  selectedCandidateId,
  onSelectCandidate,
  onCandidateUpserted,
  label = "Candidate",
  required,
  error,
}: {
  candidates: CandidateDTO[];
  selectedCandidateId: number;
  onSelectCandidate: (candidateId: number) => void;
  onCandidateUpserted?: (candidate: CandidateDTO) => void;
  label?: string;
  required?: boolean;
  error?: string;
}): React.JSX.Element {
  const [modalMode, setModalMode] = useState<"edit" | "create" | null>(null);

  const candidatesById = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates]);
  const selected = candidatesById.get(selectedCandidateId) ?? candidates[0] ?? null;

  const selectItems = useMemo(
    () =>
      candidates.map((c) => ({
        value: String(c.id),
        label: `${c.fullName} — ${c.role}`,
      })),
    [candidates],
  );

  const hasError = Boolean(error);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/25 p-3.5">
      <Field data-invalid={hasError || undefined}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel htmlFor="candidate-select" required={required}>
            <HugeiconsIcon icon={User02Icon} className="size-3.5 text-primary" />
            <span>{label}</span>
          </FieldLabel>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setModalMode("edit")}
              disabled={!selected}
            >
              <HugeiconsIcon icon={PencilEdit02Icon} data-icon="inline-start" />
              <span>Edit</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setModalMode("create")}
            >
              <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
              <span>New</span>
            </Button>
          </div>
        </div>

        <Select
          items={selectItems}
          value={selected ? String(selected.id) : undefined}
          onValueChange={(val) => {
            if (val) onSelectCandidate(Number(val));
          }}
        >
          <SelectTrigger
            id="candidate-select"
            className="w-full"
            aria-invalid={hasError || undefined}
          >
            <SelectValue placeholder="Select a candidate" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Candidates</SelectLabel>
              {selectItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {error ? <FieldError>{error}</FieldError> : null}
      </Field>

      {selected ? (
        <div className="flex flex-col gap-1.5 rounded-lg bg-card p-2.5 text-xs text-muted-foreground ring-1 ring-border/70">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="font-semibold text-foreground">{selected.fullName}</span>
            <Badge variant="secondary" className="font-mono tabular-nums">
              <HugeiconsIcon icon={Wallet01Icon} data-icon="inline-start" />
              <span>{formatSalaryInr(selected.monthlyCompensationInr)}</span>
            </Badge>
          </div>
          <div>
            {selected.addressLine1}, {formatCandidateCityStatePin(selected)}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Role: <strong className="text-foreground">{selected.role}</strong>
            </span>
            <span>
              PAN / Tax ID: <span className="font-mono text-foreground">{selected.taxId}</span>
            </span>
          </div>
        </div>
      ) : null}

      <CandidateFormModal
        open={modalMode !== null}
        candidate={modalMode === "edit" ? selected : null}
        onClose={() => setModalMode(null)}
        onSaved={(saved) => {
          onCandidateUpserted?.(saved);
          onSelectCandidate(saved.id);
        }}
      />
    </div>
  );
}
