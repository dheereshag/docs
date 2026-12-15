"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Cancel01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CandidateSelector } from "@/components/candidates/candidate-selector";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfTextField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import type { CandidateDTO } from "@/lib/types/candidate";
import { bankCreateSchema } from "@/lib/validators/bank";
import type * as z from "zod";

export type BankCreateFormValues = z.input<typeof bankCreateSchema>;

export function CreateBankCard({
  candidates,
  defaultCandidateId,
  saving,
  onCandidateUpserted,
  onSubmitValues,
  onClose,
}: {
  candidates: CandidateDTO[];
  defaultCandidateId: number;
  saving: boolean;
  onCandidateUpserted: (saved: CandidateDTO) => void;
  onSubmitValues: (values: BankCreateFormValues, resetForm: () => void) => Promise<void>;
  onClose: () => void;
}): React.JSX.Element {
  const form = useForm<BankCreateFormValues>({
    resolver: zodResolver(bankCreateSchema),
    defaultValues: {
      candidateId: defaultCandidateId,
      slug: "",
      displayName: "",
      accountNumber: "",
      ifsc: "",
      branch: "Indiranagar Branch",
    },
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = form;

  const resetDefaults = (): void => {
    reset({
      candidateId: defaultCandidateId,
      slug: "",
      displayName: "",
      accountNumber: "",
      ifsc: "",
      branch: "Indiranagar Branch",
    });
  };

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>New Bank Profile</CardTitle>
        <CardDescription>
          Add a bank account and assign its account holder. Fields marked{" "}
          <span className="text-destructive">*</span> are required.
        </CardDescription>
        <CardAction>
          <FormDirtyBadge isDirty={isDirty} dirtyLabel="Unsaved edits" cleanLabel="Draft" />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          onSubmit={handleSubmit((values) => onSubmitValues(values, resetDefaults))}
          noValidate
          className="flex flex-col gap-4"
        >
          <Controller
            control={control}
            name="candidateId"
            render={({ field, fieldState }) => (
              <CandidateSelector
                candidates={candidates}
                selectedCandidateId={field.value}
                onSelectCandidate={field.onChange}
                onCandidateUpserted={onCandidateUpserted}
                label="Account Holder"
                required
                error={fieldState.error?.message}
              />
            )}
          />

          <FieldGroup className="grid gap-3 sm:grid-cols-3">
            <RhfTextField
              control={control}
              name="slug"
              id="new-slug"
              label="Identifier (e.g. hdfc)"
              placeholder="hdfc"
              required
            />
            <RhfTextField
              control={control}
              name="displayName"
              id="new-name"
              label="Bank Name"
              placeholder="HDFC Bank"
              required
            />
            <RhfTextField
              control={control}
              name="accountNumber"
              id="new-acct"
              label="Account Number"
              placeholder="501002345678"
              required
            />
            <RhfTextField
              control={control}
              name="ifsc"
              id="new-ifsc"
              label="IFSC"
              placeholder="HDFC0001234"
              required
            />
            <RhfTextField control={control} name="branch" id="new-branch" label="Branch" required />
            <div className="flex flex-wrap items-end justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetDefaults();
                  onClose();
                }}
                disabled={saving}
              >
                <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
                <span>Cancel</span>
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
                )}
                <span>{saving ? "Creating..." : "Create Bank"}</span>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
