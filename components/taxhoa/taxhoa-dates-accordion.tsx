"use client";

import type { Control } from "react-hook-form";
import { AlertCircleIcon, Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { RhfDatePickerField, RhfDateRangePickerField } from "@/components/ui/rhf-fields";
import type { TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

const TENURE_PRESETS = [
  { label: "6 Months", months: 6 },
  { label: "1 Year", months: 12 },
  { label: "2 Years", months: 24 },
] as const;

export function TaxhoaDatesAccordionItem({
  control,
  errorCount,
  watchedDates,
  onApplyTenureMonths,
}: {
  control: Control<TaxhoaSettingsFormValues>;
  errorCount: number;
  watchedDates: { joiningDate: string; relievingDate: string; issueDate: string };
  onApplyTenureMonths: (months: number) => void;
}): React.JSX.Element {
  return (
    <AccordionItem value="tenure" className="px-4">
      <AccordionTrigger className="py-3.5 hover:no-underline">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <HugeiconsIcon icon={Calendar03Icon} className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Employment Tenure &amp; Release</span>
              {errorCount > 0 ? (
                <Badge variant="destructive">
                  <HugeiconsIcon icon={AlertCircleIcon} data-icon="inline-start" />
                  <span>
                    {errorCount} error{errorCount > 1 ? "s" : ""}
                  </span>
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-xs font-normal text-muted-foreground">
              {watchedDates.joiningDate} &rarr; {watchedDates.relievingDate} &bull; Issued{" "}
              {watchedDates.issueDate}
            </p>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <FieldGroup className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">Quick Tenure:</span>
            {TENURE_PRESETS.map((preset) => (
              <Button
                key={preset.months}
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-xs"
                onClick={() => onApplyTenureMonths(preset.months)}
              >
                <HugeiconsIcon icon={Calendar03Icon} data-icon="inline-start" />
                <span>{preset.label}</span>
              </Button>
            ))}
          </div>

          <RhfDateRangePickerField
            control={control}
            fromName="joiningDate"
            toName="relievingDate"
            id="th-tenure"
            label="Tenure (Joining → Relieving)"
            helperText="Used for Experience & Relieving letters."
            required
          />

          <RhfDatePickerField
            control={control}
            name="issueDate"
            id="th-issue"
            label="Letter Issue Date"
            helperText="Sets header and PDF created-at metadata for Experience & Relieving letters."
            required
          />
        </FieldGroup>
      </AccordionContent>
    </AccordionItem>
  );
}
