"use client";

import { RefreshIcon, RotateLeft01Icon } from "@hugeicons/core-free-icons";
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
import { DatePickerField } from "@/components/ui/date-picker";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfNumberField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import type { invoiceSettingsSchema } from "@/lib/validators/invoice";
import type * as z from "zod";

export type GeneratorFormValues = z.input<typeof invoiceSettingsSchema>;

export function InvoiceScheduleCard({
  form,
  anchorDateValue,
  anchorDateError,
  canRegenerate,
  regenerating,
  onAnchorDateChange,
  onReset,
  onSubmit,
}: {
  form: UseFormReturn<GeneratorFormValues>;
  anchorDateValue: string;
  anchorDateError?: string;
  canRegenerate: boolean;
  regenerating: boolean;
  onAnchorDateChange: (formattedDate: string) => void;
  onReset: () => void;
  onSubmit: (values: GeneratorFormValues) => Promise<void>;
}): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Schedule</CardTitle>
        <CardDescription>
          Slip count and 5th-of-month anchor date. Fields marked{" "}
          <span className="text-destructive">*</span> are required.
        </CardDescription>
        <CardAction>
          <FormDirtyBadge isDirty={canRegenerate} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <FieldGroup className="grid gap-3 sm:grid-cols-3">
            <RhfNumberField
              control={form.control}
              name="slipCount"
              id="inv-count"
              label="Slip Count"
              min={1}
              max={24}
              required
              containerClassName="sm:col-span-1"
            />
            <DatePickerField
              id="inv-anchor-date"
              label="Anchor Due Date"
              value={anchorDateValue}
              onChange={onAnchorDateChange}
              error={anchorDateError}
              required
              containerClassName="sm:col-span-2"
            />
          </FieldGroup>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              disabled={!form.formState.isDirty || regenerating}
            >
              <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
              <span>Reset</span>
            </Button>
            <Button type="submit" variant="outline" disabled={!canRegenerate || regenerating}>
              {regenerating ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
              )}
              <span>{regenerating ? "Regenerating..." : "Regenerate Slips"}</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
