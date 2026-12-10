"use client";

import { useMemo } from "react";
import { Calendar03Icon, RotateLeft01Icon, User02Icon } from "@hugeicons/core-free-icons";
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
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { Spinner } from "@/components/ui/spinner";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";

export interface TaxhoaFormState {
  candidateId: number;
  offerDate: string;
  offerDeadline: string;
  joiningDate: string;
  relievingDate: string;
  issueDate: string;
}

export type TaxhoaSectionKey = "candidate" | "dates";

export const TAXHOA_FIELD_TO_SECTION: Record<string, TaxhoaSectionKey> = {
  candidateId: "candidate",
  offerDate: "dates",
  offerDeadline: "dates",
  joiningDate: "dates",
  relievingDate: "dates",
  issueDate: "dates",
};

const ALL_SECTIONS: TaxhoaSectionKey[] = ["candidate", "dates"];

export function TaxhoaConfigForm({
  form,
  candidates,
  selectedCandidate,
  isDirty,
  saving,
  openSections,
  fieldErrors,
  onChangeOpenSections,
  onUpdateField,
  onCandidateUpserted,
  onReset,
  onSubmit,
}: {
  form: TaxhoaFormState;
  candidates: CandidateDTO[];
  selectedCandidate: CandidateDTO;
  isDirty: boolean;
  saving: boolean;
  openSections: TaxhoaSectionKey[];
  fieldErrors: Record<string, string>;
  onChangeOpenSections: (sections: TaxhoaSectionKey[]) => void;
  onUpdateField: <K extends keyof TaxhoaFormState>(key: K, value: TaxhoaFormState[K]) => void;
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
    for (const key of Object.keys(fieldErrors)) {
      const section = TAXHOA_FIELD_TO_SECTION[key];
      if (section) counts[section] += 1;
    }
    return counts;
  }, [fieldErrors]);

  return (
    <Card className="lg:col-span-5">
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold tracking-tight">Letter Configuration</CardTitle>
        <CardDescription>
          Linked via <code className="font-mono">candidate_id</code> in{" "}
          <code className="font-mono">data/studio.db</code>
        </CardDescription>
        <CardAction className="flex items-center gap-2">
          <Badge variant={isDirty ? "default" : "secondary"}>
            {isDirty ? "Unsaved edits" : "Synced"}
          </Badge>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => onChangeOpenSections(allOpen ? [] : ALL_SECTIONS)}
          >
            {allOpen ? "Collapse all" : "Expand all"}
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
              <AccordionTrigger className="py-3.5 hover:no-underline">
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
                <CandidateSelector
                  candidates={candidates}
                  selectedCandidateId={form.candidateId}
                  onSelectCandidate={(id) => onUpdateField("candidateId", id)}
                  onCandidateUpserted={onCandidateUpserted}
                />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="dates" className="px-4">
              <AccordionTrigger className="py-3.5 hover:no-underline">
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
                      {form.joiningDate} &rarr; {form.relievingDate}
                    </p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    id="th-offer"
                    label="Offer Date"
                    value={form.offerDate}
                    onChange={(e) => onUpdateField("offerDate", e.target.value)}
                    error={fieldErrors.offerDate}
                  />
                  <FormField
                    id="th-deadline"
                    label="Offer Deadline"
                    value={form.offerDeadline}
                    onChange={(e) => onUpdateField("offerDeadline", e.target.value)}
                    error={fieldErrors.offerDeadline}
                  />
                  <FormField
                    id="th-join"
                    label="Joining Date"
                    value={form.joiningDate}
                    onChange={(e) => onUpdateField("joiningDate", e.target.value)}
                    error={fieldErrors.joiningDate}
                  />
                  <FormField
                    id="th-relieve"
                    label="Relieving Date"
                    value={form.relievingDate}
                    onChange={(e) => onUpdateField("relievingDate", e.target.value)}
                    error={fieldErrors.relievingDate}
                  />
                  <FormField
                    id="th-issue"
                    label="Letter Issue Date"
                    value={form.issueDate}
                    onChange={(e) => onUpdateField("issueDate", e.target.value)}
                    error={fieldErrors.issueDate}
                    containerClassName="sm:col-span-2"
                  />
                </FieldGroup>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>

        <CardFooter className="justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onReset} disabled={!isDirty || saving}>
            <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
            <span>Reset</span>
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? <Spinner data-icon="inline-start" /> : null}
            <span>{saving ? "Saving..." : "Save TaxHoa Settings"}</span>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
