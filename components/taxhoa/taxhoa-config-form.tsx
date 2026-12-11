"use client";

import { useMemo } from "react";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import {
  ArrowDown01Icon,
  ArrowUp01Icon,
  Calendar03Icon,
  FloppyDiskIcon,
  RotateLeft01Icon,
  User02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CandidateSelector } from "@/components/candidates/candidate-selector";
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
import { FieldGroup } from "@/components/ui/field";
import { RhfDatePickerField, RhfDateRangePickerField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import { deriveOfferDeadline, formatSalaryInr, parseTaxhoaDate } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

export type TaxhoaSectionKey = "candidate" | "dates";

export const TAXHOA_FIELD_TO_SECTION: Record<string, TaxhoaSectionKey> = {
  candidateId: "candidate",
  offerDate: "dates",
  joiningDate: "dates",
  relievingDate: "dates",
  issueDate: "dates",
};

const ALL_SECTIONS: TaxhoaSectionKey[] = ["candidate", "dates"];

export function TaxhoaConfigForm({
  control,
  errors,
  watchedDates,
  candidates,
  selectedCandidate,
  isDirty,
  saving,
  openSections,
  onChangeOpenSections,
  onCandidateUpserted,
  onReset,
  onSubmit,
}: {
  control: Control<TaxhoaSettingsFormValues>;
  errors: FieldErrors<TaxhoaSettingsFormValues>;
  watchedDates: {
    offerDate: string;
    joiningDate: string;
    relievingDate: string;
    issueDate: string;
  };
  candidates: CandidateDTO[];
  selectedCandidate: CandidateDTO;
  isDirty: boolean;
  saving: boolean;
  openSections: TaxhoaSectionKey[];
  onChangeOpenSections: (sections: TaxhoaSectionKey[]) => void;
  onCandidateUpserted: (candidate: CandidateDTO) => void;
  onReset: () => void;
  onSubmit: (e: React.FormEvent) => void;
}): React.JSX.Element {
  const allOpen = openSections.length === ALL_SECTIONS.length;

  const errorCounts = useMemo(() => {
    const counts: Record<TaxhoaSectionKey, number> = {
      candidate: 0,
      dates: 0,
    };
    for (const key of Object.keys(errors)) {
      const section = TAXHOA_FIELD_TO_SECTION[key];
      if (section) counts[section] += 1;
    }
    return counts;
  }, [errors]);

  const offerDateParsed = parseTaxhoaDate(watchedDates.offerDate);
  const relievingDateParsed = parseTaxhoaDate(watchedDates.relievingDate);
  const derivedDeadline = deriveOfferDeadline(watchedDates.offerDate);

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold tracking-tight">Letter Configuration</CardTitle>
        <CardDescription>
          Linked via <code className="font-mono">candidate_id</code> in{" "}
          <code className="font-mono">data/studio.db</code>. Fields marked{" "}
          <span className="text-destructive">*</span> are required.
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2">
          <FormDirtyBadge isDirty={isDirty} />
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => onChangeOpenSections(allOpen ? [] : ALL_SECTIONS)}
          >
            <HugeiconsIcon
              icon={allOpen ? ArrowUp01Icon : ArrowDown01Icon}
              data-icon="inline-start"
            />
            <span>{allOpen ? "Collapse all" : "Expand all"}</span>
          </Button>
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
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <HugeiconsIcon icon={User02Icon} className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Candidate Profile</span>
                      {errorCounts.candidate > 0 ? (
                        <Badge variant="destructive">
                          {errorCounts.candidate} error{errorCounts.candidate > 1 ? "s" : ""}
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
                      required
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dates" className="px-4">
              <AccordionTrigger className="py-3 hover:no-underline">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                    <HugeiconsIcon icon={Calendar03Icon} className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Letter Dates</span>
                      {errorCounts.dates > 0 ? (
                        <Badge variant="destructive">
                          {errorCounts.dates} error{errorCounts.dates > 1 ? "s" : ""}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      Offer {watchedDates.offerDate} &bull; {watchedDates.joiningDate} &rarr;{" "}
                      {watchedDates.relievingDate}
                    </p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <FieldGroup className="flex flex-col gap-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <RhfDatePickerField
                      control={control}
                      name="offerDate"
                      id="th-offer"
                      label="Offer Date"
                      required
                    />
                    <div className="flex flex-col justify-end gap-1.5 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-muted-foreground">Offer Deadline</span>
                        <Badge variant="outline">Auto (+3 days)</Badge>
                      </div>
                      <span className="font-semibold text-foreground">
                        {derivedDeadline || "—"}
                      </span>
                    </div>
                  </div>

                  <RhfDateRangePickerField
                    control={control}
                    fromName="joiningDate"
                    toName="relievingDate"
                    id="th-tenure"
                    label="Employment Tenure (Joining → Relieving)"
                    minDate={offerDateParsed}
                    helperText="Joining date must be on or after the offer date."
                    required
                  />

                  <RhfDatePickerField
                    control={control}
                    name="issueDate"
                    id="th-issue"
                    label="Letter Issue Date"
                    minDate={relievingDateParsed}
                    helperText="Issue date must be on or after the relieving date."
                    required
                  />
                </FieldGroup>
              </AccordionContent>
            </AccordionItem>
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
            <span>{saving ? "Saving..." : "Save TaxHoa Settings"}</span>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
