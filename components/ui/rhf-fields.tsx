"use client";

import type * as React from "react";
import {
  Controller,
  useController,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import { DatePickerField, DateRangePickerField } from "@/components/ui/date-picker";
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
  minDate,
  maxDate,
  clearable,
  onClear,
  ...rest
}: BaseRhfProps<TFieldValues> & {
  minDate?: Date;
  maxDate?: Date;
  clearable?: boolean;
  onClear?: () => void;
}): React.JSX.Element {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <DatePickerField
          {...rest}
          minDate={minDate}
          maxDate={maxDate}
          clearable={clearable}
          onClear={onClear}
          value={typeof field.value === "string" ? field.value : ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function RhfDateRangePickerField<TFieldValues extends FieldValues>({
  control,
  fromName,
  toName,
  id,
  label,
  required,
  helperText,
  placeholder,
  containerClassName,
  disabled,
  minDate,
  maxDate,
}: {
  control: Control<TFieldValues>;
  fromName: FieldPath<TFieldValues>;
  toName: FieldPath<TFieldValues>;
  id: string;
  label: string;
  required?: boolean;
  helperText?: React.ReactNode;
  placeholder?: string;
  containerClassName?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
}): React.JSX.Element {
  const fromCtrl = useController({ control, name: fromName });
  const toCtrl = useController({ control, name: toName });

  const errorMessage = fromCtrl.fieldState.error?.message ?? toCtrl.fieldState.error?.message;

  return (
    <DateRangePickerField
      id={id}
      label={label}
      required={required}
      helperText={helperText}
      placeholder={placeholder}
      containerClassName={containerClassName}
      disabled={disabled}
      minDate={minDate}
      maxDate={maxDate}
      fromValue={typeof fromCtrl.field.value === "string" ? fromCtrl.field.value : ""}
      toValue={typeof toCtrl.field.value === "string" ? toCtrl.field.value : ""}
      onRangeChange={({ from, to }) => {
        fromCtrl.field.onChange(from);
        toCtrl.field.onChange(to);
      }}
      onBlur={() => {
        fromCtrl.field.onBlur();
        toCtrl.field.onBlur();
      }}
      error={errorMessage}
    />
  );
}
