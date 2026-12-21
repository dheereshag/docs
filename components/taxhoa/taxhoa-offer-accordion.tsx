"use client";

import { Controller, type Control } from "react-hook-form";
import { AlertCircleIcon, File01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { RhfDatePickerField, RhfNumberField } from "@/components/ui/rhf-fields";
import { Switch } from "@/components/ui/switch";
import { nextCalendarDay } from "@/lib/taxhoa/format";
import type { TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

export function TaxhoaOfferAccordionItem({
  control,
  errorCount,
  offerReleaseDate,
  isUnpaidIntern,
  summaryText,
}: {
  control: Control<TaxhoaSettingsFormValues>;
  errorCount: number;
  offerReleaseDate: string;
  isUnpaidIntern: boolean;
  summaryText: string;
}): React.JSX.Element {
  return (
    <AccordionItem value="offer" className="px-4">
      <AccordionTrigger className="py-3.5 hover:no-underline">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <HugeiconsIcon icon={File01Icon} className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Offer Letter</span>
              {errorCount > 0 ? (
                <Badge variant="destructive">
                  <HugeiconsIcon icon={AlertCircleIcon} data-icon="inline-start" />
                  <span>
                    {errorCount} error{errorCount > 1 ? "s" : ""}
                  </span>
                </Badge>
              ) : null}
            </div>
            <p className="truncate text-xs font-normal text-muted-foreground">{summaryText}</p>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <FieldGroup className="flex flex-col gap-3">
          <RhfDatePickerField
            control={control}
            name="offerReleaseDate"
            id="th-offer-release"
            label="Offer Release Date"
            helperText="Sets Offer Letter header date, +3 day acceptance deadline, and PDF created-at metadata."
            required
          />

          <RhfDatePickerField
            control={control}
            name="joiningDate"
            id="th-joining"
            label="Joining Date"
            minDate={nextCalendarDay(offerReleaseDate)}
            helperText="Must be strictly later than the Offer Release Date."
            required
          />

          <Controller
            control={control}
            name="isUnpaidIntern"
            render={({ field }) => (
              <Field orientation="horizontal" className="rounded-lg border bg-muted/30 p-3">
                <FieldContent>
                  <FieldLabel htmlFor="th-unpaid-intern">Unpaid Intern</FieldLabel>
                  <FieldDescription>
                    Switches the Offer Letter to an unpaid internship offer and hides salary.
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id="th-unpaid-intern"
                  checked={Boolean(field.value)}
                  onCheckedChange={field.onChange}
                />
              </Field>
            )}
          />

          {!isUnpaidIntern ? (
            <RhfNumberField
              control={control}
              name="offerCompensationInr"
              id="th-offer-salary"
              label="Offer Monthly Salary (INR)"
              min={1000}
              step={100}
              helperText="Can differ from current candidate salary."
              required
            />
          ) : null}
        </FieldGroup>
      </AccordionContent>
    </AccordionItem>
  );
}
