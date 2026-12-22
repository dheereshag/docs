"use client";

import { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Cancel01Icon,
  FloppyDiskIcon,
  PlusSignIcon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { upsertTaxhoaHikeAction } from "@/app/actions/taxhoa";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { FormField } from "@/components/ui/form-field";
import {
  RhfDatePickerField,
  RhfNumberField,
  RhfTextField,
  RhfTextareaField,
} from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import {
  formatHikePercent,
  formatSalaryInr,
  formatTaxhoaDate,
  getTaxhoaHikePdfFileName,
  nextCalendarDay,
  parseTaxhoaDate,
  toTaxhoaDateIso,
} from "@/lib/taxhoa/format";
import { resolveHikeBaselineForDate } from "@/lib/taxhoa/hikes";
import type { TaxhoaHikeDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import { taxhoaHikeSchema, type TaxhoaHikeFormValues } from "@/lib/validators/taxhoa";

function getSuggestedEffectiveDate(taxhoa: TaxhoaSettingsDTO): string {
  const minDay = nextCalendarDay(taxhoa.joiningDate);
  const relievingDay = parseTaxhoaDate(taxhoa.relievingDate);
  const today = new Date();
  if (minDay && today < minDay) {
    return formatTaxhoaDate(minDay);
  }
  if (relievingDay && today > relievingDay) {
    return formatTaxhoaDate(relievingDay);
  }
  return formatTaxhoaDate(today);
}

function toDefaultValues(
  taxhoa: TaxhoaSettingsDTO,
  hike?: TaxhoaHikeDTO | null,
): TaxhoaHikeFormValues {
  if (hike) {
    return {
      id: hike.id,
      settingsId: taxhoa.id,
      letterDate: hike.letterDate,
      effectiveDate: hike.effectiveDate,
      previousCompensationInr: hike.previousCompensationInr,
      revisedCompensationInr: hike.revisedCompensationInr,
      newRole: hike.newRole ?? "",
      note: hike.note ?? "",
    };
  }

  const suggestedEffective = getSuggestedEffectiveDate(taxhoa);
  const suggestedIso = toTaxhoaDateIso(suggestedEffective);
  const baseline = resolveHikeBaselineForDate({
    effectiveDateIso: suggestedIso,
    existingHikes: taxhoa.hikes,
    context: {
      offerCompensationInr: taxhoa.offerCompensationInr,
      isUnpaidIntern: taxhoa.isUnpaidIntern,
      candidateRole: taxhoa.candidate.role,
    },
  });

  return {
    settingsId: taxhoa.id,
    letterDate: suggestedEffective,
    effectiveDate: suggestedEffective,
    previousCompensationInr: null,
    revisedCompensationInr:
      baseline.autoPreviousCompensationInr > 0
        ? Math.round((baseline.autoPreviousCompensationInr * 1.1) / 500) * 500
        : 25000,
    newRole: "",
    note: "",
  };
}

function formatSourceLabel(baseline: ReturnType<typeof resolveHikeBaselineForDate>): string {
  if (baseline.source === "prior-hike") {
    return `Auto-derived from prior hike (${baseline.priorEffectiveDate ?? "earlier"})`;
  }
  if (baseline.source === "unpaid-intern") {
    return "Auto-derived from unpaid internship offer";
  }
  return "Auto-derived from Offer Letter";
}

export function TaxhoaHikeFormModal({
  open,
  taxhoa,
  hike,
  onClose,
  onSaved,
}: {
  open: boolean;
  taxhoa: TaxhoaSettingsDTO;
  hike?: TaxhoaHikeDTO | null;
  onClose: () => void;
  onSaved: (saved: TaxhoaHikeDTO, isEdit: boolean) => void;
}): React.JSX.Element {
  const { pending, errorMsg, clearMessages, run } = useAsyncAction();
  const isEditing = Boolean(hike?.id);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm<TaxhoaHikeFormValues>({
    resolver: zodResolver(taxhoaHikeSchema),
    defaultValues: toDefaultValues(taxhoa, hike),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  useEffect(() => {
    if (open) {
      reset(toDefaultValues(taxhoa, hike));
      clearMessages();
    }
  }, [open, taxhoa, hike, reset, clearMessages]);

  const [watchedEffective, watchedPrevOverride, watchedRevised, watchedNote] = useWatch({
    control,
    name: ["effectiveDate", "previousCompensationInr", "revisedCompensationInr", "note"],
  });

  const effectiveDateIso = useMemo(() => toTaxhoaDateIso(watchedEffective), [watchedEffective]);

  const baseline = useMemo(
    () =>
      resolveHikeBaselineForDate({
        effectiveDateIso,
        excludeHikeId: hike?.id,
        existingHikes: taxhoa.hikes,
        context: {
          offerCompensationInr: taxhoa.offerCompensationInr,
          isUnpaidIntern: taxhoa.isUnpaidIntern,
          candidateRole: taxhoa.candidate.role,
        },
      }),
    [effectiveDateIso, hike?.id, taxhoa],
  );

  const hasManualOverride =
    typeof watchedPrevOverride === "number" && Number.isFinite(watchedPrevOverride);
  const resolvedPrevious = hasManualOverride
    ? watchedPrevOverride
    : baseline.autoPreviousCompensationInr;
  const revisedValid =
    typeof watchedRevised === "number" && Number.isFinite(watchedRevised) && watchedRevised >= 0;
  const deltaInr = revisedValid ? watchedRevised - resolvedPrevious : null;
  const pct =
    deltaInr !== null && resolvedPrevious > 0
      ? Math.round((deltaInr / resolvedPrevious) * 1000) / 10
      : null;

  const minEffectiveDate = useMemo(() => nextCalendarDay(taxhoa.joiningDate), [taxhoa.joiningDate]);
  const maxEffectiveDate = useMemo(
    () => parseTaxhoaDate(taxhoa.relievingDate),
    [taxhoa.relievingDate],
  );

  const previewFileName = effectiveDateIso
    ? getTaxhoaHikePdfFileName(taxhoa.candidate.fullName, effectiveDateIso)
    : `Salary_Revision_Letter_${taxhoa.candidate.fullName.replace(/\s+/g, "_")}_YYYY-MM-DD.pdf`;

  const noteLength = typeof watchedNote === "string" ? watchedNote.length : 0;

  async function onSubmit(values: TaxhoaHikeFormValues): Promise<void> {
    clearMessages();
    const res = await run(() => upsertTaxhoaHikeAction(values), {
      fallbackError: "Failed to save hike letter.",
    });
    if (res?.ok && res.hike) {
      onSaved(res.hike, isEditing);
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
            <DialogTitle>
              {hike ? `Edit Hike Letter (${hike.effectiveDate})` : "New Hike Letter"}
            </DialogTitle>
            <FormDirtyBadge
              isDirty={isDirty}
              dirtyLabel="Unsaved edits"
              cleanLabel={isEditing ? "Synced" : "Draft"}
            />
          </div>
          <DialogDescription>
            Creates a decoupled Salary Revision Letter for {taxhoa.candidate.fullName}. Fields
            marked <span className="text-destructive">*</span> are required.
          </DialogDescription>
        </DialogHeader>

        <StatusBanner errorMsg={errorMsg} />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <RhfDatePickerField
              control={control}
              name="letterDate"
              id="th-hike-letter-date"
              label="Letter Date"
              helperText="Header date and PDF created-at metadata (can precede or follow effective date)."
              required
            />
            <RhfDatePickerField
              control={control}
              name="effectiveDate"
              id="th-hike-effective-date"
              label="Effective Date"
              minDate={minEffectiveDate}
              maxDate={maxEffectiveDate}
              helperText={
                taxhoa.relievingDate
                  ? `After ${taxhoa.joiningDate} and on or before ${taxhoa.relievingDate}.`
                  : `Strictly after ${taxhoa.joiningDate}.`
              }
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Controller
              control={control}
              name="previousCompensationInr"
              render={({ field, fieldState }) => (
                <FormField
                  id="th-hike-prev-salary"
                  label="Previous Monthly Salary Override (INR)"
                  type="number"
                  min={0}
                  step={500}
                  placeholder={`Auto: ${baseline.autoPreviousCompensationInr}`}
                  name={field.name}
                  ref={field.ref}
                  value={
                    typeof field.value === "number" && Number.isFinite(field.value)
                      ? String(field.value)
                      : typeof field.value === "string"
                        ? field.value
                        : ""
                  }
                  onChange={(e) => {
                    const raw = e.target.value;
                    field.onChange(raw.trim() === "" ? null : Number(raw));
                  }}
                  onBlur={field.onBlur}
                  helperText={`Leave blank to use auto-derived ${formatSalaryInr(baseline.autoPreviousCompensationInr)}.`}
                  error={fieldState.error?.message}
                />
              )}
            />
            <RhfNumberField
              control={control}
              name="revisedCompensationInr"
              id="th-hike-revised-salary"
              label="Revised Monthly Salary (INR)"
              min={1000}
              step={500}
              helperText="Consolidated monthly compensation in INR."
              required
            />
          </div>

          <RhfTextField
            control={control}
            name="newRole"
            id="th-hike-new-role"
            label="New Role / Designation (Optional)"
            placeholder={`Current: ${baseline.previousRole}`}
            helperText="Leave blank if title is unchanged; does not modify the shared Candidate profile."
          />

          <RhfTextareaField
            control={control}
            name="note"
            id="th-hike-note"
            label="Note / Reason (Optional)"
            rows={3}
            placeholder="e.g., Annual performance review recognizing backend architecture ownership."
            rightHint={`${noteLength}/400`}
            helperText="Rendered as an optional paragraph above the compensation summary table."
          />

          <div className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-foreground">Live Summary</span>
              {deltaInr !== null ? (
                <Badge variant={deltaInr > 0 ? "secondary" : "outline"} className="tabular-nums">
                  {deltaInr > 0
                    ? `+${formatSalaryInr(deltaInr)} (${formatHikePercent(pct)})`
                    : deltaInr === 0
                      ? "No salary change"
                      : `${formatSalaryInr(deltaInr)} (lower than previous)`}
                </Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground">
              {hasManualOverride
                ? "Using manual previous salary override"
                : formatSourceLabel(baseline)}
              :{" "}
              <span className="font-medium text-foreground tabular-nums">
                {formatSalaryInr(resolvedPrevious)}/mo
              </span>
              {revisedValid ? (
                <>
                  {" → "}
                  <span className="font-medium text-foreground tabular-nums">
                    {formatSalaryInr(watchedRevised)}/mo
                  </span>{" "}
                  ({formatSalaryInr(watchedRevised * 12)}/yr)
                </>
              ) : null}
            </p>
            <p className="truncate text-muted-foreground">
              PDF file: <span className="font-mono text-foreground">{previewFileName}</span>
            </p>
          </div>

          <DialogFooter className="gap-2">
            {isEditing ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => reset(toDefaultValues(taxhoa, hike))}
                disabled={!isDirty || pending}
              >
                <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
                <span>Reset</span>
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
              <span>Cancel</span>
            </Button>
            <Button type="submit" disabled={pending || (isEditing && !isDirty)}>
              {pending ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <HugeiconsIcon
                  icon={isEditing ? FloppyDiskIcon : PlusSignIcon}
                  data-icon="inline-start"
                />
              )}
              <span>
                {pending ? "Saving..." : isEditing ? "Save Revision" : "Create Hike Letter"}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
