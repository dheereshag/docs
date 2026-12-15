"use client";

import type { Control } from "react-hook-form";
import { AlertCircleIcon, Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfDatePickerField, RhfDateRangePickerField } from "@/components/ui/rhf-fields";
import type { TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

export function TaxhoaDatesAccordionItem({
  control,
  errorCount,
  watchedDates,
  offerDateParsed,
  relievingDateParsed,
}: {
  control: Control<TaxhoaSettingsFormValues>;
  errorCount: number;
  watchedDates: { offerDate: string; joiningDate: string; relievingDate: string };
  offerDateParsed?: Date;
  relievingDateParsed?: Date;
}): React.JSX.Element {
  return (
    <AccordionItem value="dates" className="px-4">
      <AccordionTrigger className="py-3.5 hover:no-underline">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <HugeiconsIcon icon={Calendar03Icon} className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Employment Dates</span>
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
              Offer {watchedDates.offerDate} &bull; {watchedDates.joiningDate} &rarr;{" "}
              {watchedDates.relievingDate}
            </p>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <FieldGroup className="flex flex-col gap-3">
          <RhfDatePickerField
            control={control}
            name="offerDate"
            id="th-offer"
            label="Offer Date"
            required
          />

          <RhfDateRangePickerField
            control={control}
            fromName="joiningDate"
            toName="relievingDate"
            id="th-tenure"
            label="Employment Tenure (Joining → Relieving)"
            minDate={offerDateParsed}
            helperText="Joining date must be on or after the offer date."
            required
          />

          <RhfDatePickerField
            control={control}
            name="issueDate"
            id="th-issue"
            label="Letter Issue Date"
            minDate={relievingDateParsed}
            helperText="Issue date must be on or after the relieving date."
            required
          />
        </FieldGroup>
      </AccordionContent>
    </AccordionItem>
  );
}
