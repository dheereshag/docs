"use client";

import type * as React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { DatePickerField } from "@/components/ui/date-picker";
import { FormField, TextareaField } from "@/components/ui/form-field";

interface BaseRhfProps<TFieldValues extends FieldValues> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  id: string;
  label: string;
  required?: boolean;
  helperText?: React.ReactNode;
  rightHint?: React.ReactNode;
  containerClassName?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function RhfTextField<TFieldValues extends FieldValues>({
  control,
  name,
  ...rest
}: BaseRhfProps<TFieldValues> & {
  type?: React.HTMLInputTypeAttribute;
  autoComplete?: string;
}): React.JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          {...rest}
          name={field.name}
          ref={field.ref}
          value={typeof field.value === "string" ? field.value : String(field.value ?? "")}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function RhfNumberField<TFieldValues extends FieldValues>({
  control,
  name,
  min,
  max,
  step,
  ...rest
}: BaseRhfProps<TFieldValues> & {
  min?: number;
  max?: number;
  step?: number | string;
}): React.JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FormField
          {...rest}
          type="number"
          min={min}
          max={max}
          step={step}
          name={field.name}
          ref={field.ref}
          value={
            typeof field.value === "number" && Number.isFinite(field.value)
              ? String(field.value)
              : ""
          }
          onChange={(e) => {
            const raw = e.target.value;
            field.onChange(raw.trim() === "" ? Number.NaN : Number(raw));
          }}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function RhfTextareaField<TFieldValues extends FieldValues>({
  control,
  name,
  rows,
  ...rest
}: BaseRhfProps<TFieldValues> & { rows?: number }): React.JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextareaField
          {...rest}
          rows={rows}
          name={field.name}
          ref={field.ref}
          value={typeof field.value === "string" ? field.value : String(field.value ?? "")}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function RhfDatePickerField<TFieldValues extends FieldValues>({
  control,
  name,
  ...rest
}: BaseRhfProps<TFieldValues>): React.JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <DatePickerField
          {...rest}
          value={typeof field.value === "string" ? field.value : ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
