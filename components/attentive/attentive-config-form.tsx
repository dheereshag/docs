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
import {
  ATTENTIVE_FIELD_TO_SECTION,
  type AttentiveSectionKey,
} from "@/components/attentive/attentive-export";
import { AttentiveFlexiAccordionItem } from "@/components/attentive/attentive-flexi-accordion";
import { AttentiveOfferAccordionItem } from "@/components/attentive/attentive-offer-accordion";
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
import { Spinner } from "@/components/ui/spinner";
import { formatAttentiveCandidateAddressLines } from "@/lib/attentive/letter-content";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { AttentiveSettingsFormValues } from "@/lib/validators/attentive";

export function AttentiveConfigForm({
  control,
  errors,
  liveData,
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
  control: Control<AttentiveSettingsFormValues>;
  errors: FieldErrors<AttentiveSettingsFormValues>;
  liveData: AttentiveSettingsDTO;
  candidates: CandidateDTO[];
  selectedCandidate: CandidateDTO;
  isDirty: boolean;
  saving: boolean;
  openSections: AttentiveSectionKey[];
  onChangeOpenSections: (sections: AttentiveSectionKey[]) => void;
  onCandidateUpserted: (candidate: CandidateDTO) => void;
  onReset: () => void;
  onSubmit: (e: React.FormEvent) => void;
}): React.JSX.Element {
  const counts = useMemo(() => {
    const c: Record<AttentiveSectionKey, number> = { candidate: 0, offer: 0, flexi: 0 };
    for (const key of Object.keys(errors)) {
      const sec = ATTENTIVE_FIELD_TO_SECTION[key];
      if (sec) c[sec] += 1;
    }
    return c;
  }, [errors]);

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold tracking-tight">Offer Configuration</CardTitle>
        <CardDescription>
          Edit Attentive offer fields and Annexure-1 CTC inputs. Fields marked{" "}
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
            onValueChange={(next) => onChangeOpenSections(next as AttentiveSectionKey[])}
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
                      {counts.candidate > 0 ? (
                        <Badge variant="destructive">
                          <HugeiconsIcon icon={AlertCircleIcon} data-icon="inline-start" />
                          <span>
                            {counts.candidate} error{counts.candidate > 1 ? "s" : ""}
                          </span>
                        </Badge>
                      ) : null}
                    </div>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                      {selectedCandidate.fullName} &bull; {liveData.designation}
                    </p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-4">
                <FieldGroup className="flex flex-col gap-3">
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
                  <p className="text-xs text-muted-foreground">
                    Offer address:{" "}
                    <span className="text-foreground">
                      {formatAttentiveCandidateAddressLines(selectedCandidate).join(" ")}
                    </span>
                  </p>
                </FieldGroup>
              </AccordionContent>
            </AccordionItem>

            <AttentiveOfferAccordionItem
              control={control}
              errorCount={counts.offer}
              liveData={liveData}
            />

            <AttentiveFlexiAccordionItem
              control={control}
              errorCount={counts.flexi}
              totalFbwAnnual={liveData.annexure.totalFbw.annual}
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
