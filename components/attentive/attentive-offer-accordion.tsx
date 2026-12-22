"use client";

import type { Control } from "react-hook-form";
import { AlertCircleIcon, File01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfDatePickerField, RhfNumberField, RhfTextField } from "@/components/ui/rhf-fields";
import { nextCalendarDay } from "@/lib/taxhoa/format";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import type { AttentiveSettingsFormValues } from "@/lib/validators/attentive";

export function AttentiveOfferAccordionItem({
  control,
  errorCount,
  liveData,
}: {
  control: Control<AttentiveSettingsFormValues>;
  errorCount: number;
  liveData: AttentiveSettingsDTO;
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
              <span className="font-semibold text-foreground">Offer &amp; CTC</span>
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
              Ref {liveData.referenceNo} &bull; {liveData.offerDateFormatted} &bull; INR{" "}
              {liveData.annualFixedCtcFormatted}
            </p>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <RhfDatePickerField
            control={control}
            name="offerDate"
            id="att-offer-date"
            label="Offer Date"
            required
          />
          <RhfDatePickerField
            control={control}
            name="joiningDate"
            id="att-joining-date"
            label="Date of Joining"
            minDate={nextCalendarDay(liveData.offerDate)}
            required
          />
          <RhfTextField
            control={control}
            name="referenceNo"
            id="att-ref"
            label="Reference No"
            required
          />
          <RhfTextField control={control} name="grade" id="att-grade" label="Grade" required />
          <RhfTextField
            control={control}
            name="designation"
            id="att-role"
            label="Designation"
            containerClassName="sm:col-span-2"
            required
          />
          <RhfTextField
            control={control}
            name="department"
            id="att-dept"
            label="Department"
            required
          />
          <RhfTextField control={control} name="location" id="att-loc" label="Location" required />
          <RhfNumberField
            control={control}
            name="annualFixedCtc"
            id="att-ctc"
            label="Annual Fixed CTC (INR)"
            min={100000}
            step={1000}
            required
          />
          <RhfNumberField
            control={control}
            name="performanceBonus"
            id="att-bonus"
            label="Performance Bonus (INR)"
            min={0}
            step={1000}
            required
          />
          <RhfNumberField
            control={control}
            name="probationMonths"
            id="att-prob"
            label="Probation (Months)"
            min={0}
            max={24}
            step={1}
            containerClassName="sm:col-span-2"
            required
          />
        </FieldGroup>
      </AccordionContent>
    </AccordionItem>
  );
}
