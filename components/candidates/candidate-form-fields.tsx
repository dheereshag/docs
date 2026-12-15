"use client";

import type { Control } from "react-hook-form";
import { User02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "@/components/ui/badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfNumberField, RhfTextField } from "@/components/ui/rhf-fields";
import type { CandidateFormValues } from "@/lib/validators/candidate";

export function CandidateFormFields({
  control,
  derivedFullName,
  previewComp,
}: {
  control: Control<CandidateFormValues>;
  derivedFullName: string;
  previewComp: string;
}): React.JSX.Element {
  return (
    <>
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
        <RhfTextField
          control={control}
          name="addressLine2"
          id="cand-addr2"
          label="Address Line 2"
          containerClassName="sm:col-span-2"
        />
        <RhfTextField control={control} name="city" id="cand-city" label="City" required />
        <RhfTextField control={control} name="state" id="cand-state" label="State" required />
        <RhfTextField control={control} name="pinCode" id="cand-pin" label="PIN Code" required />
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
    </>
  );
}
