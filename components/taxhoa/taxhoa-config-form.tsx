"use client";

import { useMemo } from "react";
import {
  Calendar03Icon,
  File02Icon,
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
import { FieldGroup } from "@/components/ui/field";
import { FormField, TextareaField } from "@/components/ui/form-field";
import { Spinner } from "@/components/ui/spinner";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";

export interface TaxhoaFormState {
  candidateId: number;
  company: string;
  companyShort: string;
  founderName: string;
  founderTitle: string;
  offerDate: string;
  offerDeadline: string;
  joiningDate: string;
  relievingDate: string;
  issueDate: string;
  brandTagline: string;
  orgAddress: string;
  supportEmail: string;
  workingHours: string;
  benefitsText: string;
  employmentTerms: string;
}

export type TaxhoaSectionKey = "candidate" | "employment" | "letterhead";

export const TAXHOA_FIELD_TO_SECTION: Record<string, TaxhoaSectionKey> = {
  candidateId: "candidate",
  company: "employment",
  companyShort: "employment",
  founderName: "employment",
  founderTitle: "employment",
  offerDate: "employment",
  offerDeadline: "employment",
  joiningDate: "employment",
  relievingDate: "employment",
  issueDate: "employment",
  brandTagline: "letterhead",
  orgAddress: "letterhead",
  supportEmail: "letterhead",
  workingHours: "letterhead",
  benefits: "letterhead",
  employmentTerms: "letterhead",
};

const ALL_SECTIONS: TaxhoaSectionKey[] = ["candidate", "employment", "letterhead"];

export function TaxhoaConfigForm({
  form,
  candidates,
  selectedCandidate,
  parsedBenefitsCount,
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
  parsedBenefitsCount: number;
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
      employment: 0,
      letterhead: 0,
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
        <CardTitle className="taxhoa-serif text-xl font-bold">Letter Configuration</CardTitle>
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

            <AccordionItem value="employment" className="px-4">
              <AccordionTrigger className="py-3.5 hover:no-underline">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                    <HugeiconsIcon icon={Calendar03Icon} className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Employment &amp; Dates</span>
                      {errorCounts.employment > 0 ? (
                        <Badge variant="destructive">
                          {errorCounts.employment} error{errorCounts.employment > 1 ? "s" : ""}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      {form.companyShort || "Company"} &bull; {form.joiningDate} &rarr;{" "}
                      {form.relievingDate}
                    </p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    id="th-comp"
                    label="Company Legal Name"
                    value={form.company}
                    onChange={(e) => onUpdateField("company", e.target.value)}
                    error={fieldErrors.company}
                  />
                  <FormField
                    id="th-cshort"
                    label="Company Short Name"
                    value={form.companyShort}
                    onChange={(e) => onUpdateField("companyShort", e.target.value)}
                    error={fieldErrors.companyShort}
                  />
                  <FormField
                    id="th-founder"
                    label="Signatory Name"
                    value={form.founderName}
                    onChange={(e) => onUpdateField("founderName", e.target.value)}
                    error={fieldErrors.founderName}
                  />
                  <FormField
                    id="th-ftitle"
                    label="Signatory Title"
                    value={form.founderTitle}
                    onChange={(e) => onUpdateField("founderTitle", e.target.value)}
                    error={fieldErrors.founderTitle}
                  />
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

            <AccordionItem value="letterhead" className="px-4">
              <AccordionTrigger className="py-3.5 hover:no-underline">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                    <HugeiconsIcon icon={File02Icon} className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">Letterhead &amp; Terms</span>
                      {errorCounts.letterhead > 0 ? (
                        <Badge variant="destructive">
                          {errorCounts.letterhead} error{errorCounts.letterhead > 1 ? "s" : ""}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      {form.supportEmail || "No email"} &bull; {parsedBenefitsCount} benefit
                      {parsedBenefitsCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <FieldGroup className="gap-3">
                  <FormField
                    id="th-tag"
                    label="Brand Tagline"
                    value={form.brandTagline}
                    onChange={(e) => onUpdateField("brandTagline", e.target.value)}
                    error={fieldErrors.brandTagline}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <FormField
                      id="th-addr"
                      label="Organization Address"
                      value={form.orgAddress}
                      onChange={(e) => onUpdateField("orgAddress", e.target.value)}
                      error={fieldErrors.orgAddress}
                    />
                    <FormField
                      id="th-email"
                      label="Support Email"
                      type="email"
                      value={form.supportEmail}
                      onChange={(e) => onUpdateField("supportEmail", e.target.value)}
                      error={fieldErrors.supportEmail}
                    />
                  </div>
                  <FormField
                    id="th-hours"
                    label="Working Hours"
                    value={form.workingHours}
                    onChange={(e) => onUpdateField("workingHours", e.target.value)}
                    error={fieldErrors.workingHours}
                  />
                  <TextareaField
                    id="th-benefits"
                    label="Benefits (one per line)"
                    rows={4}
                    value={form.benefitsText}
                    onChange={(e) => onUpdateField("benefitsText", e.target.value)}
                    error={fieldErrors.benefits}
                    rightHint={`${parsedBenefitsCount} item${parsedBenefitsCount === 1 ? "" : "s"}`}
                  />
                  <TextareaField
                    id="th-terms"
                    label="Employment Terms"
                    rows={3}
                    value={form.employmentTerms}
                    onChange={(e) => onUpdateField("employmentTerms", e.target.value)}
                    error={fieldErrors.employmentTerms}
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
