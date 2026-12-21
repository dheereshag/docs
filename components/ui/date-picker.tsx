"use client";

import { useEffect, useState } from "react";
import { startOfDay } from "date-fns";
import type { DateRange, Matcher } from "react-day-picker";
import { ArrowDown01Icon, Calendar03Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatTaxhoaDate, parseTaxhoaDate } from "@/lib/taxhoa/format";
import { cn } from "@/lib/utils";

function buildDisabledMatchers(minDate?: Date, maxDate?: Date): Matcher[] | undefined {
  const matchers: Matcher[] = [];
  if (minDate) {
    matchers.push({ before: startOfDay(minDate) });
  }
  if (maxDate) {
    matchers.push({ after: startOfDay(maxDate) });
  }
  return matchers.length > 0 ? matchers : undefined;
}

export function DatePickerField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  helperText,
  required,
  placeholder = "Pick a date",
  containerClassName,
  disabled,
  minDate,
  maxDate,
  clearable,
  onClear,
}: {
  id: string;
  label: string;
  value: string | null | undefined;
  onChange: (formattedDate: string) => void;
  onBlur?: () => void;
  error?: string;
  helperText?: React.ReactNode;
  required?: boolean;
  placeholder?: string;
  containerClassName?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  clearable?: boolean;
  onClear?: () => void;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [timeZone, setTimeZone] = useState<string | undefined>(undefined);

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  const selectedDate = parseTaxhoaDate(value);
  const hasError = Boolean(error);
  const errorId = `${id}-error`;

  return (
    <Field data-invalid={hasError || undefined} className={containerClassName}>
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) onBlur?.();
        }}
      >
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? errorId : undefined}
              data-empty={!selectedDate}
              className={cn(
                "w-full justify-between text-left font-normal data-[empty=true]:text-muted-foreground",
              )}
            />
          }
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <HugeiconsIcon icon={Calendar03Icon} data-icon="inline-start" />
            <span className="truncate">
              {selectedDate ? formatTaxhoaDate(selectedDate) : placeholder}
            </span>
          </span>
          <HugeiconsIcon icon={ArrowDown01Icon} data-icon="inline-end" />
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            defaultMonth={selectedDate ?? minDate}
            captionLayout="dropdown"
            startMonth={new Date(2015, 0)}
            endMonth={new Date(2035, 11)}
            disabled={buildDisabledMatchers(minDate, maxDate)}
            timeZone={timeZone}
            onSelect={(nextDate) => {
              if (!nextDate) return;
              onChange(formatTaxhoaDate(nextDate));
              setOpen(false);
              onBlur?.();
            }}
          />
          {clearable && selectedDate ? (
            <div className="border-t p-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 w-full justify-center text-xs text-muted-foreground hover:text-destructive"
                onClick={() => {
                  if (onClear) {
                    onClear();
                  } else {
                    onChange("");
                  }
                  setOpen(false);
                  onBlur?.();
                }}
              >
                <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
                <span>Clear date</span>
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
      {helperText ? <FieldDescription>{helperText}</FieldDescription> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}

export function DateRangePickerField({
  id,
  label,
  fromValue,
  toValue,
  onRangeChange,
  onBlur,
  error,
  helperText,
  required,
  placeholder = "Pick joining & relieving dates",
  containerClassName,
  disabled,
  minDate,
  maxDate,
}: {
  id: string;
  label: string;
  fromValue: string;
  toValue: string;
  onRangeChange: (next: { from: string; to: string }) => void;
  onBlur?: () => void;
  error?: string;
  helperText?: React.ReactNode;
  required?: boolean;
  placeholder?: string;
  containerClassName?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [timeZone, setTimeZone] = useState<string | undefined>(undefined);

  useEffect(() => {
    setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  const fromDate = parseTaxhoaDate(fromValue);
  const toDate = parseTaxhoaDate(toValue);
  const selectedRange: DateRange | undefined =
    fromDate || toDate ? { from: fromDate, to: toDate } : undefined;
  const hasError = Boolean(error);
  const errorId = `${id}-error`;

  return (
    <Field data-invalid={hasError || undefined} className={containerClassName}>
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) onBlur?.();
        }}
      >
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-invalid={hasError || undefined}
              aria-describedby={hasError ? errorId : undefined}
              data-empty={!fromDate && !toDate}
              className={cn(
                "w-full justify-between text-left font-normal data-[empty=true]:text-muted-foreground",
              )}
            />
          }
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <HugeiconsIcon icon={Calendar03Icon} data-icon="inline-start" />
            <span className="truncate">
              {fromDate && toDate
                ? `${formatTaxhoaDate(fromDate)} → ${formatTaxhoaDate(toDate)}`
                : fromDate
                  ? `${formatTaxhoaDate(fromDate)} → Select end date`
                  : placeholder}
            </span>
          </span>
          <HugeiconsIcon icon={ArrowDown01Icon} data-icon="inline-end" />
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
          <Calendar
            mode="range"
            selected={selectedRange}
            defaultMonth={fromDate ?? minDate}
            numberOfMonths={2}
            captionLayout="dropdown"
            startMonth={new Date(2015, 0)}
            endMonth={new Date(2035, 11)}
            disabled={buildDisabledMatchers(minDate, maxDate)}
            timeZone={timeZone}
            onSelect={(range) => {
              onRangeChange({
                from: range?.from ? formatTaxhoaDate(range.from) : "",
                to: range?.to ? formatTaxhoaDate(range.to) : "",
              });
            }}
          />
        </PopoverContent>
      </Popover>
      {helperText ? <FieldDescription>{helperText}</FieldDescription> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}
