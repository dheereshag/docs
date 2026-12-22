"use client";

import type { Control } from "react-hook-form";
import { AlertCircleIcon, MoneyBag02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { FieldGroup } from "@/components/ui/field";
import { RhfNumberField } from "@/components/ui/rhf-fields";
import type { AttentiveSettingsFormValues } from "@/lib/validators/attentive";

export function AttentiveFlexiAccordionItem({
  control,
  errorCount,
  totalFbwAnnual,
}: {
  control: Control<AttentiveSettingsFormValues>;
  errorCount: number;
  totalFbwAnnual: number;
}): React.JSX.Element {
  return (
    <AccordionItem value="flexi" className="px-4">
      <AccordionTrigger className="py-3.5 hover:no-underline">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
            <HugeiconsIcon icon={MoneyBag02Icon} className="size-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">Flexi Benefit Wallets</span>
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
              Total FBW: INR {totalFbwAnnual.toLocaleString("en-IN")} / yr
            </p>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <RhfNumberField
            control={control}
            name="flexiMealInr"
            id="att-meal"
            label="Meal (Annual)"
            min={0}
            step={100}
          />
          <RhfNumberField
            control={control}
            name="flexiFuelInr"
            id="att-fuel"
            label="Fuel (Annual)"
            min={0}
            step={100}
          />
          <RhfNumberField
            control={control}
            name="flexiGiftInr"
            id="att-gift"
            label="Gift (Annual)"
            min={0}
            step={100}
          />
        </FieldGroup>
      </AccordionContent>
    </AccordionItem>
  );
}
