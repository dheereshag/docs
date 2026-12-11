"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  Cancel01Icon,
  FloppyDiskIcon,
  PlusSignIcon,
  RotateLeft01Icon,
  User02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { upsertCandidateAction } from "@/app/actions/candidate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfNumberField, RhfTextField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { deriveCandidateFullName } from "@/lib/candidates/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import { candidateSchema, type CandidateFormValues } from "@/lib/validators/candidate";

function toDefaultValues(candidate?: CandidateDTO | null): CandidateFormValues {
  return {
    ...(candidate?.id ? { id: candidate.id } : {}),
    firstName: candidate?.firstName ?? "",
    middleName: candidate?.middleName ?? "",
    lastName: candidate?.lastName ?? "",
    role: candidate?.role ?? "",
    addressLine1: candidate?.addressLine1 ?? "",
    city: candidate?.city ?? "",
    state: candidate?.state ?? "",
    pinCode: candidate?.pinCode ?? "",
    taxId: candidate?.taxId ?? "",
    monthlyCompensationInr: candidate?.monthlyCompensationInr ?? 92000,
  };
}

export function CandidateFormModal({
  open,
  candidate,
  onClose,
  onSaved,
}: {
  open: boolean;
  candidate?: CandidateDTO | null;
  onClose: () => void;
  onSaved: (candidate: CandidateDTO) => void;
}): React.JSX.Element {
  const { pending, errorMsg, clearMessages, run } = useAsyncAction();

  const form = useForm<CandidateFormValues>({
    resolver: zodResolver(candidateSchema),
    defaultValues: toDefaultValues(candidate),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = form;

  useEffect(() => {
    if (open) {
      reset(toDefaultValues(candidate));
      clearMessages();
    }
  }, [open, candidate, reset, clearMessages]);

  const [firstName, middleName, lastName, monthlyComp] = useWatch({
    control,
    name: ["firstName", "middleName", "lastName", "monthlyCompensationInr"],
  });

  const derivedFullName = deriveCandidateFullName({
    firstName: firstName ?? "",
    middleName: middleName ?? "",
    lastName: lastName ?? "",
  });

  const previewComp =
    typeof monthlyComp === "number" && Number.isFinite(monthlyComp) && monthlyComp > 0
      ? formatSalaryInr(monthlyComp)
      : "—";

  const isEditing = Boolean(candidate?.id);

  async function onSubmit(values: CandidateFormValues): Promise<void> {
    clearMessages();
    const res = await run(() => upsertCandidateAction(values), {
      fallbackError: "Failed to save candidate.",
    });
    if (res?.ok && res.candidate) {
      onSaved(res.candidate);
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
            <DialogTitle>
              {candidate ? `Edit Candidate: ${candidate.fullName}` : "New Candidate Profile"}
            </DialogTitle>
            <FormDirtyBadge
              isDirty={isDirty}
              dirtyLabel="Unsaved edits"
              cleanLabel={isEditing ? "Synced" : "Draft"}
            />
          </div>
          <DialogDescription>
            Shared across TaxHoa, Invoices, and Bank Statements. Fields marked{" "}
            <span className="text-destructive">*</span> are required.
          </DialogDescription>
        </DialogHeader>

        <StatusBanner errorMsg={errorMsg} />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
            <span className="text-muted-foreground">Full Name</span>
            <Badge variant="outline" className="font-medium">
              <HugeiconsIcon icon={User02Icon} data-icon="inline-start" />
              <span>{derivedFullName || "Enter first and last name"}</span>
            </Badge>
          </div>

          <FieldGroup className="grid gap-3 sm:grid-cols-3">
            <RhfTextField
              control={control}
              name="firstName"
              id="cand-firstname"
              label="First Name"
              placeholder="Kaushlendra"
              required
            />
            <RhfTextField
              control={control}
              name="middleName"
              id="cand-middlename"
              label="Middle Name"
              placeholder="Optional"
            />
            <RhfTextField
              control={control}
              name="lastName"
              id="cand-lastname"
              label="Last Name"
              placeholder="Singh"
              required
            />
          </FieldGroup>

          <FieldGroup className="grid gap-3 sm:grid-cols-2">
            <RhfTextField
              control={control}
              name="role"
              id="cand-role"
              label="Role / Scope"
              required
              containerClassName="sm:col-span-2"
            />
            <RhfTextField
              control={control}
              name="addressLine1"
              id="cand-addr"
              label="Address Line 1"
              required
              containerClassName="sm:col-span-2"
            />
            <RhfTextField control={control} name="city" id="cand-city" label="City" required />
            <RhfTextField control={control} name="state" id="cand-state" label="State" required />
            <RhfTextField
              control={control}
              name="pinCode"
              id="cand-pin"
              label="PIN Code"
              required
            />
            <RhfTextField
              control={control}
              name="taxId"
              id="cand-taxid"
              label="Tax ID / PAN"
              required
            />
            <RhfNumberField
              control={control}
              name="monthlyCompensationInr"
              id="cand-comp"
              label="Monthly Compensation (INR)"
              min={1}
              step={1}
              required
              helperText={
                <>
                  Formatted as <span className="font-semibold text-foreground">{previewComp}</span>
                </>
              }
              containerClassName="sm:col-span-2"
            />
          </FieldGroup>

          <DialogFooter className="gap-2">
            {isEditing ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => reset(toDefaultValues(candidate))}
                disabled={!isDirty || pending}
              >
                <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
                <span>Reset</span>
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
              <span>Cancel</span>
            </Button>
            <Button type="submit" disabled={pending || (isEditing && !isDirty)}>
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <HugeiconsIcon
                  icon={isEditing ? FloppyDiskIcon : PlusSignIcon}
                  data-icon="inline-start"
                />
              )}
              <span>
                {pending ? "Saving..." : isEditing ? "Save Candidate" : "Create Candidate"}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
