"use client";

import { PlusSignIcon, RotateLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { UseFormReturn } from "react-hook-form";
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
import { RhfNumberField, RhfTextField, RhfTextareaField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import type { bankTransactionSchema } from "@/lib/validators/bank";
import type * as z from "zod";

export type BankTxnFormValues = z.input<typeof bankTransactionSchema>;

export function BankTransactionFormCard({
  form,
  saving,
  onSubmit,
}: {
  form: UseFormReturn<BankTxnFormValues>;
  saving: boolean;
  onSubmit: (values: BankTxnFormValues) => Promise<void>;
}): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Add Transaction</CardTitle>
        <CardDescription>Append a debit or credit entry to the statement ledger.</CardDescription>
        <CardAction>
          <FormDirtyBadge
            isDirty={form.formState.isDirty}
            dirtyLabel="Unsaved edits"
            cleanLabel="Draft"
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup className="gap-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <RhfTextField
                control={form.control}
                name="txnDate"
                id="t-date"
                label="Date"
                placeholder="01 Nov 2026"
                required
              />
              <RhfNumberField
                control={form.control}
                name="debit"
                id="t-debit"
                label="Debit"
                min={0}
                step="0.01"
                required
              />
              <RhfNumberField
                control={form.control}
                name="credit"
                id="t-credit"
                label="Credit"
                min={0}
                step="0.01"
                required
              />
            </div>
            <RhfTextareaField
              control={form.control}
              name="details"
              id="t-details"
              label="Transaction Details"
              placeholder="UPI/..."
              required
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
              <Button type="submit" variant="outline" disabled={saving}>
                {saving ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
                )}
                <span>{saving ? "Adding..." : "Add Transaction"}</span>
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
