"use client";

import { useCallback, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { updateAttentiveSettingsAction } from "@/app/actions/attentive";
import { AttentiveConfigForm } from "@/components/attentive/attentive-config-form";
import {
  ATTENTIVE_FIELD_TO_SECTION,
  buildLiveAttentiveSettings,
  exportAttentivePdf,
  toAttentiveDefaultValues,
  type AttentiveSectionKey,
} from "@/components/attentive/attentive-export";
import { AttentiveExportsCard } from "@/components/attentive/attentive-exports-card";
import { AttentiveHeader } from "@/components/attentive/attentive-header";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useMergedCandidates } from "@/lib/hooks/use-merged-candidates";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import type { CandidateDTO } from "@/lib/types/candidate";
import {
  attentiveSettingsSchema,
  type AttentiveSettingsFormValues,
} from "@/lib/validators/attentive";

export function AttentiveWorkspace({
  data,
  candidates: initialCandidates,
}: {
  data: AttentiveSettingsDTO;
  candidates: CandidateDTO[];
}): React.JSX.Element {
  const [openSections, setOpenSections] = useState<AttentiveSectionKey[]>([
    "candidate",
    "offer",
    "flexi",
  ]);
  const [exporting, setExporting] = useState(false);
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
  } = useForm<AttentiveSettingsFormValues>({
    resolver: zodResolver(attentiveSettingsSchema),
    defaultValues: toAttentiveDefaultValues(data),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const watched = useWatch({ control });
  const notifyCandidateUpdated = useCallback((msg: string) => setStatusMsg(msg), [setStatusMsg]);
  const { candidatesList, selectedCandidate, handleCandidateUpserted } = useMergedCandidates(
    initialCandidates,
    watched.candidateId ?? data.candidateId,
    data.candidate,
    notifyCandidateUpdated,
  );

  const liveData = useMemo(
    () => buildLiveAttentiveSettings({ data, selectedCandidate, watched }),
    [data, selectedCandidate, watched],
  );

  const handleReset = useCallback(() => {
    reset();
    clearMessages();
    setStatusMsg("Reverted unsaved changes.");
  }, [reset, clearMessages, setStatusMsg]);

  async function onSubmit(values: AttentiveSettingsFormValues): Promise<void> {
    clearMessages();
    const res = await run(() => updateAttentiveSettingsAction(values), {
      fallbackError: "Failed to save Attentive settings.",
      successMessage: "Attentive settings saved.",
    });
    if (res?.ok) {
      reset(values);
    }
  }

  function onInvalid(invalidErrors: typeof errors): void {
    const sectionsToOpen = new Set<AttentiveSectionKey>();
    for (const key of Object.keys(invalidErrors)) {
      const sec = ATTENTIVE_FIELD_TO_SECTION[key];
      if (sec) sectionsToOpen.add(sec);
    }
    if (sectionsToOpen.size > 0) {
      setOpenSections((prev) => [...new Set([...prev, ...sectionsToOpen])]);
    }
    setErrorMsg("Please review the highlighted fields.");
  }

  async function handleExport(): Promise<void> {
    setExporting(true);
    setErrorMsg(null);
    try {
      const msg = await exportAttentivePdf({ data: liveData, candidate: selectedCandidate });
      setStatusMsg(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AttentiveHeader
        candidateFullName={selectedCandidate.fullName}
        exporting={exporting}
        onExport={handleExport}
      />

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AttentiveConfigForm
            control={control}
            errors={errors}
            liveData={liveData}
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

        <AttentiveExportsCard liveData={liveData} exporting={exporting} onExport={handleExport} />
      </div>
    </div>
  );
}
