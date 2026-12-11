"use client";

import type * as React from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface BaseFieldProps {
  id: string;
  label: string;
  error?: string;
  helperText?: React.ReactNode;
  rightHint?: React.ReactNode;
  containerClassName?: string;
}

export interface FormFieldProps extends BaseFieldProps, Omit<React.ComponentProps<"input">, "id"> {}

export function FormField({
  id,
  label,
  error,
  helperText,
  rightHint,
  containerClassName,
  className,
  required,
  ...props
}: FormFieldProps): React.JSX.Element {
  const errorId = `${id}-error`;
  const hasError = Boolean(error);

  return (
    <Field data-invalid={hasError || undefined} className={containerClassName}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
        {rightHint ? <span className="text-xs text-muted-foreground">{rightHint}</span> : null}
      </div>
      <Input
        id={id}
        required={required}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        className={className}
        {...props}
      />
      {helperText ? <FieldDescription>{helperText}</FieldDescription> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}

export interface TextareaFieldProps
  extends BaseFieldProps, Omit<React.ComponentProps<"textarea">, "id"> {}

export function TextareaField({
  id,
  label,
  error,
  helperText,
  rightHint,
  containerClassName,
  className,
  required,
  ...props
}: TextareaFieldProps): React.JSX.Element {
  const errorId = `${id}-error`;
  const hasError = Boolean(error);

  return (
    <Field data-invalid={hasError || undefined} className={containerClassName}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
        {rightHint ? <span className="text-xs text-muted-foreground">{rightHint}</span> : null}
      </div>
      <Textarea
        id={id}
        required={required}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        className={className}
        {...props}
      />
      {helperText ? <FieldDescription>{helperText}</FieldDescription> : null}
      {error ? <FieldError id={errorId}>{error}</FieldError> : null}
    </Field>
  );
}
