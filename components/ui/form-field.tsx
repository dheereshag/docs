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

export interface FormFieldProps
  extends BaseFieldProps, Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> {}

export function FormField({
  id,
  label,
  error,
  helperText,
  rightHint,
  containerClassName,
  className,
  ...props
}: FormFieldProps): React.JSX.Element {
  const errorId = `${id}-error`;
  const hasError = Boolean(error);

  return (
    <Field data-invalid={hasError || undefined} className={containerClassName}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {rightHint ? <span className="text-xs text-muted-foreground">{rightHint}</span> : null}
      </div>
      <Input
        id={id}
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
  extends BaseFieldProps, Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> {}

export function TextareaField({
  id,
  label,
  error,
  helperText,
  rightHint,
  containerClassName,
  className,
  ...props
}: TextareaFieldProps): React.JSX.Element {
  const errorId = `${id}-error`;
  const hasError = Boolean(error);

  return (
    <Field data-invalid={hasError || undefined} className={containerClassName}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {rightHint ? <span className="text-xs text-muted-foreground">{rightHint}</span> : null}
      </div>
      <Textarea
        id={id}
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
