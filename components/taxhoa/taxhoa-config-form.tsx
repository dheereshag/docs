"use client";

import { useMemo } from "react";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import {
  AlertCircleIcon,
  FloppyDiskIcon,
  RotateLeft01Icon,
  User02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CandidateSelector } from "@/components/candidates/candidate-selector";
import { TaxhoaDatesAccordionItem } from "@/components/taxhoa/taxhoa-dates-accordion";
import { TaxhoaOfferAccordionItem } from "@/components/taxhoa/taxhoa-offer-accordion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { Spinner } from "@/components/ui/spinner";
import { TAXHOA_FIELD_TO_SECTION, type TaxhoaSectionKey } from "@/components/taxhoa/taxhoa-export";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import type { TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

export function TaxhoaConfigForm({
  control,
  errors,
  watchedSummary,
  candidates,
  selectedCandidate,
  isDirty,
  saving,
  openSections,
  onChangeOpenSections,
  onCandidateUpserted,
  onApplyTenureMonths,
  onClearRelieving,
  onClearIssueDate,
  onReset,
  onSubmit,
}: {
  control: Control<TaxhoaSettingsFormValues>;
  errors: FieldErrors<TaxhoaSettingsFormValues>;
  watchedSummary: TaxhoaSettingsDTO;
  candidates: CandidateDTO[];
  selectedCandidate: CandidateDTO;
  isDirty: boolean;
  saving: boolean;
  openSections: TaxhoaSectionKey[];
  onChangeOpenSections: (sections: TaxhoaSectionKey[]) => void;
  onCandidateUpserted: (candidate: CandidateDTO) => void;
  onApplyTenureMonths: (months: number) => void;
  onClearRelieving: () => void;
  onClearIssueDate: () => void;
  onReset: () => void;
  onSubmit: (e: React.FormEvent) => void;
}): React.JSX.Element {
  const errorCounts = useMemo(() => {
    const counts: Record<TaxhoaSectionKey, number> = {
      candidate: 0,
      offer: 0,
      tenure: 0,
    };
    for (const key of Object.keys(errors)) {
      const section = TAXHOA_FIELD_TO_SECTION[key];
      if (section) counts[section] += 1;
    }
    return counts;
  }, [errors]);

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold tracking-tight">Letter Details</CardTitle>
        <CardDescription>
          Select the candidate and employment dates. Fields marked{" "}
          <span className="text-destructive">*</span> are required.
        </CardDescription>
        <CardAction>
          <FormDirtyBadge isDirty={isDirty} />
        </CardAction>
      </CardHeader>

      <form onSubmit={onSubmit} noValidate>
        <CardContent className="px-0">
          <Accordion
            multiple
            value={openSections}
            onValueChange={(next) => onChangeOpenSections(next as TaxhoaSectionKey[])}
          >
            <AccordionItem value="candidate" className="px-4">
              <AccordionTrigger className="py-3.5 hover:no-underline">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                    <HugeiconsIcon icon={User02Icon} className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Candidate</span>
                      {errorCounts.candidate > 0 ? (
                        <Badge variant="destructive">
                          <HugeiconsIcon icon={AlertCircleIcon} data-icon="inline-start" />
                          <span>
                            {errorCounts.candidate} error{errorCounts.candidate > 1 ? "s" : ""}
                          </span>
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      {selectedCandidate.fullName} &bull; {selectedCandidate.role} &bull;{" "}
                      {formatSalaryInr(selectedCandidate.monthlyCompensationInr)}
                    </p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <Controller
                  control={control}
                  name="candidateId"
                  render={({ field, fieldState }) => (
                    <CandidateSelector
                      candidates={candidates}
                      selectedCandidateId={field.value}
                      onSelectCandidate={field.onChange}
                      onCandidateUpserted={onCandidateUpserted}
                      label="Candidate"
                      required
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </AccordionContent>
            </AccordionItem>

            <TaxhoaOfferAccordionItem
              control={control}
              errorCount={errorCounts.offer}
              offerReleaseDate={watchedSummary.offerReleaseDate}
              isUnpaidIntern={watchedSummary.isUnpaidIntern}
              summaryText={`${watchedSummary.offerReleaseDate} • Joins ${watchedSummary.joiningDate} • ${watchedSummary.isUnpaidIntern ? "Unpaid Intern" : watchedSummary.formattedSalaryInr}`}
            />

            <TaxhoaDatesAccordionItem
              control={control}
              errorCount={errorCounts.tenure}
              watchedDates={watchedSummary}
              onApplyTenureMonths={onApplyTenureMonths}
              onClearRelieving={onClearRelieving}
              onClearIssueDate={onClearIssueDate}
            />
          </Accordion>
        </CardContent>

        <CardFooter className="flex-wrap justify-between gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={!isDirty || saving}
          >
            <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
            <span>Reset</span>
          </Button>
          <Button type="submit" disabled={!isDirty || saving}>
            {saving ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={FloppyDiskIcon} data-icon="inline-start" />
            )}
            <span>{saving ? "Saving..." : "Save Settings"}</span>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
