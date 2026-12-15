"use client";

import { FloppyDiskIcon, RotateLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Controller, type UseFormReturn } from "react-hook-form";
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
import { Spinner } from "@/components/ui/spinner";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { invoiceSellerSchema } from "@/lib/validators/invoice";
import type * as z from "zod";

export type SellerFormValues = z.input<typeof invoiceSellerSchema>;

export function InvoiceContractorCard({
  form,
  candidates,
  saving,
  onCandidateUpserted,
  onSubmit,
}: {
  form: UseFormReturn<SellerFormValues>;
  candidates: CandidateDTO[];
  saving: boolean;
  onCandidateUpserted: (saved: CandidateDTO) => void;
  onSubmit: (values: SellerFormValues) => Promise<void>;
}): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Contractor</CardTitle>
        <CardDescription>Select the contractor billed on these invoices.</CardDescription>
        <CardAction>
          <FormDirtyBadge isDirty={form.formState.isDirty} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Controller
            control={form.control}
            name="candidateId"
            render={({ field, fieldState }) => (
              <CandidateSelector
                candidates={candidates}
                selectedCandidateId={field.value}
                onSelectCandidate={field.onChange}
                onCandidateUpserted={onCandidateUpserted}
                label="Contractor"
                required
                error={fieldState.error?.message}
              />
            )}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => form.reset()}
              disabled={!form.formState.isDirty || saving}
            >
              <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
              <span>Reset</span>
            </Button>
            <Button type="submit" disabled={!form.formState.isDirty || saving}>
              {saving ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <HugeiconsIcon icon={FloppyDiskIcon} data-icon="inline-start" />
              )}
              <span>{saving ? "Saving..." : "Save Contractor"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
