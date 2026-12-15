"use client";

import { useCallback, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { updateTaxhoaSettingsAction } from "@/app/actions/taxhoa";
import {
  TAXHOA_FIELD_TO_SECTION,
  TaxhoaConfigForm,
  type TaxhoaSectionKey,
} from "@/components/taxhoa/taxhoa-config-form";
import { TaxhoaExportsCard } from "@/components/taxhoa/taxhoa-exports-card";
import { TaxhoaHeader } from "@/components/taxhoa/taxhoa-header";
import { StatusBanner } from "@/components/ui/status-banner";
import { exportTaxhoaLettersPdf } from "@/components/taxhoa/taxhoa-export";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useMergedCandidates } from "@/lib/hooks/use-merged-candidates";
import { deriveOfferDeadline, formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import { taxhoaSettingsSchema, type TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

function toDefaultValues(taxhoa: TaxhoaSettingsDTO): TaxhoaSettingsFormValues {
  return {
    id: taxhoa.id,
    candidateId: taxhoa.candidateId,
    offerDate: taxhoa.offerDate,
    joiningDate: taxhoa.joiningDate,
    relievingDate: taxhoa.relievingDate,
    issueDate: taxhoa.issueDate,
  };
}

export function TaxhoaWorkspace({
  taxhoa,
  candidates: initialCandidates,
}: {
  taxhoa: TaxhoaSettingsDTO;
  candidates: CandidateDTO[];
}): React.JSX.Element {
  const [openSections, setOpenSections] = useState<TaxhoaSectionKey[]>(["candidate", "dates"]);
  const [downloadingTarget, setDownloadingTarget] = useState<string | null>(null);
  const {
    pending: saving,
    errorMsg,
    statusMsg,
    setErrorMsg,
    setStatusMsg,
    clearMessages,
    run,
  } = useAsyncAction();

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, errors },
  } = useForm<TaxhoaSettingsFormValues>({
    resolver: zodResolver(taxhoaSettingsSchema),
    defaultValues: toDefaultValues(taxhoa),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const watched = useWatch({ control });
  const notifyCandidateUpdated = useCallback((msg: string) => setStatusMsg(msg), [setStatusMsg]);
  const { candidatesList, selectedCandidate, handleCandidateUpserted } = useMergedCandidates(
    initialCandidates,
    watched.candidateId ?? taxhoa.candidateId,
    taxhoa.candidate,
    notifyCandidateUpdated,
  );

  const offerDateValue = watched.offerDate ?? taxhoa.offerDate;
  const liveTaxhoa = useMemo<TaxhoaSettingsDTO>(
    () => ({
      ...taxhoa,
      candidateId: selectedCandidate.id,
      candidate: selectedCandidate,
      formattedSalaryInr: formatSalaryInr(selectedCandidate.monthlyCompensationInr),
      offerDate: offerDateValue,
      offerDeadline: deriveOfferDeadline(offerDateValue),
      joiningDate: watched.joiningDate ?? taxhoa.joiningDate,
      relievingDate: watched.relievingDate ?? taxhoa.relievingDate,
      issueDate: watched.issueDate ?? taxhoa.issueDate,
    }),
    [taxhoa, selectedCandidate, offerDateValue, watched],
  );

  const handleReset = useCallback(() => {
    reset();
    clearMessages();
    setStatusMsg("Reverted unsaved changes.");
  }, [reset, clearMessages, setStatusMsg]);

  async function onSubmit(values: TaxhoaSettingsFormValues): Promise<void> {
    clearMessages();
    const res = await run(() => updateTaxhoaSettingsAction(values), {
      fallbackError: "Failed to save TaxHoa settings.",
      successMessage: "TaxHoa settings saved.",
    });
    if (res?.ok) {
      reset(values);
    }
  }

  function onInvalid(invalidErrors: typeof errors): void {
    const sectionsToOpen = new Set<TaxhoaSectionKey>();
    for (const key of Object.keys(invalidErrors)) {
      const section = TAXHOA_FIELD_TO_SECTION[key];
      if (section) sectionsToOpen.add(section);
    }
    if (sectionsToOpen.size > 0) {
      setOpenSections((prev) => [...new Set([...prev, ...sectionsToOpen])]);
    }
    setErrorMsg("Please review the highlighted fields.");
  }

  async function exportPdfs(targets: TaxhoaLetterDTO[], targetKey: string): Promise<void> {
    if (targets.length === 0) return;

    setDownloadingTarget(targetKey);
    setErrorMsg(null);
    try {
      const msg = await exportTaxhoaLettersPdf({
        targets,
        taxhoa: liveTaxhoa,
        candidate: selectedCandidate,
      });
      setStatusMsg(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloadingTarget(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <TaxhoaHeader
        candidateFullName={selectedCandidate.fullName}
        letterCount={taxhoa.letters.length}
        downloadingAll={downloadingTarget === "all"}
        downloadingAny={downloadingTarget !== null}
        onExportAll={() => exportPdfs(taxhoa.letters, "all")}
      />

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TaxhoaConfigForm
            control={control}
            errors={errors}
            watchedDates={{
              offerDate: liveTaxhoa.offerDate,
              joiningDate: liveTaxhoa.joiningDate,
              relievingDate: liveTaxhoa.relievingDate,
              issueDate: liveTaxhoa.issueDate,
            }}
            candidates={candidatesList}
            selectedCandidate={selectedCandidate}
            isDirty={isDirty}
            saving={saving}
            openSections={openSections}
            onChangeOpenSections={setOpenSections}
            onCandidateUpserted={handleCandidateUpserted}
            onReset={handleReset}
            onSubmit={handleSubmit(onSubmit, onInvalid)}
          />
        </div>

        <TaxhoaExportsCard
          letters={taxhoa.letters}
          liveTaxhoa={liveTaxhoa}
          candidateFullName={selectedCandidate.fullName}
          downloadingTarget={downloadingTarget}
          onExportLetter={(letter) => exportPdfs([letter], letter.slug)}
        />
      </div>
    </div>
  );
}
