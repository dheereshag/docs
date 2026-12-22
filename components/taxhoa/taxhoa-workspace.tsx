"use client";

import { useCallback, useMemo, useState } from "react";
import { addMonths } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { updateTaxhoaSettingsAction } from "@/app/actions/taxhoa";
import { TaxhoaConfigForm } from "@/components/taxhoa/taxhoa-config-form";
import {
  buildLiveTaxhoaSettings,
  exportTaxhoaHikesPdf,
  exportTaxhoaLettersPdf,
  TAXHOA_FIELD_TO_SECTION,
  toTaxhoaDefaultValues,
  type TaxhoaSectionKey,
} from "@/components/taxhoa/taxhoa-export";
import { TaxhoaExportsCard } from "@/components/taxhoa/taxhoa-exports-card";
import { TaxhoaHeader } from "@/components/taxhoa/taxhoa-header";
import { TaxhoaHikesCard } from "@/components/taxhoa/taxhoa-hikes-card";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useMergedCandidates } from "@/lib/hooks/use-merged-candidates";
import { formatTaxhoaDate, parseTaxhoaDate } from "@/lib/taxhoa/format";
import { isTaxhoaLetterReady } from "@/lib/taxhoa/letter-content";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaHikeDTO, TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import { taxhoaSettingsSchema, type TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

export function TaxhoaWorkspace({
  taxhoa,
  candidates: initialCandidates,
}: {
  taxhoa: TaxhoaSettingsDTO;
  candidates: CandidateDTO[];
}): React.JSX.Element {
  const [openSections, setOpenSections] = useState<TaxhoaSectionKey[]>([
    "candidate",
    "offer",
    "tenure",
  ]);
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
    setValue,
    getValues,
    formState: { isDirty, errors },
  } = useForm<TaxhoaSettingsFormValues>({
    resolver: zodResolver(taxhoaSettingsSchema),
    defaultValues: toTaxhoaDefaultValues(taxhoa),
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

  const liveTaxhoa = useMemo(
    () => buildLiveTaxhoaSettings({ taxhoa, selectedCandidate, watched }),
    [taxhoa, selectedCandidate, watched],
  );

  const readyLetters = useMemo(
    () => taxhoa.letters.filter((letter) => isTaxhoaLetterReady(letter, liveTaxhoa)),
    [taxhoa.letters, liveTaxhoa],
  );

  const handleReset = useCallback(() => {
    reset();
    clearMessages();
    setStatusMsg("Reverted unsaved changes.");
  }, [reset, clearMessages, setStatusMsg]);

  const handleApplyTenureMonths = useCallback(
    (months: number) => {
      const start = parseTaxhoaDate(getValues("joiningDate")) ?? new Date();
      setValue("relievingDate", formatTaxhoaDate(addMonths(start, months)), { shouldDirty: true });
    },
    [getValues, setValue],
  );

  const handleClearRelieving = useCallback(() => {
    setValue("relievingDate", null, { shouldDirty: true });
    setValue("issueDate", null, { shouldDirty: true });
  }, [setValue]);

  const handleClearIssueDate = useCallback(() => {
    setValue("issueDate", null, { shouldDirty: true });
  }, [setValue]);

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

  async function exportAllPdfs(): Promise<void> {
    const totalCount = readyLetters.length + taxhoa.hikes.length;
    if (totalCount === 0) return;

    setDownloadingTarget("all");
    setErrorMsg(null);
    try {
      if (readyLetters.length > 0) {
        await exportTaxhoaLettersPdf({
          targets: readyLetters,
          taxhoa: liveTaxhoa,
          candidate: selectedCandidate,
        });
      }
      if (taxhoa.hikes.length > 0) {
        await exportTaxhoaHikesPdf({
          targets: taxhoa.hikes,
          taxhoa,
          candidate: taxhoa.candidate,
        });
      }
      setStatusMsg(`Exported ${totalCount} TaxHoa PDF${totalCount === 1 ? "" : "s"}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloadingTarget(null);
    }
  }

  async function exportHikes(targets: TaxhoaHikeDTO[], targetKey: string): Promise<void> {
    if (targets.length === 0) return;

    setDownloadingTarget(targetKey);
    setErrorMsg(null);
    try {
      const msg = await exportTaxhoaHikesPdf({
        targets,
        taxhoa,
        candidate: taxhoa.candidate,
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
        letterCount={readyLetters.length + taxhoa.hikes.length}
        downloadingAll={downloadingTarget === "all"}
        downloadingAny={downloadingTarget !== null}
        onExportAll={exportAllPdfs}
      />

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TaxhoaConfigForm
            control={control}
            errors={errors}
            watchedSummary={liveTaxhoa}
            candidates={candidatesList}
            selectedCandidate={selectedCandidate}
            isDirty={isDirty}
            saving={saving}
            openSections={openSections}
            onChangeOpenSections={setOpenSections}
            onCandidateUpserted={handleCandidateUpserted}
            onApplyTenureMonths={handleApplyTenureMonths}
            onClearRelieving={handleClearRelieving}
            onClearIssueDate={handleClearIssueDate}
            onReset={handleReset}
            onSubmit={handleSubmit(onSubmit, onInvalid)}
          />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-7">
          <TaxhoaExportsCard
            letters={taxhoa.letters}
            liveTaxhoa={liveTaxhoa}
            candidateFullName={selectedCandidate.fullName}
            downloadingTarget={downloadingTarget}
            onExportLetter={(letter) => exportPdfs([letter], letter.slug)}
          />

          <TaxhoaHikesCard
            taxhoa={taxhoa}
            settingsDirty={isDirty}
            downloadingTarget={downloadingTarget}
            onExportHike={(hike) => exportHikes([hike], `hike-${hike.id}`)}
            onNotify={(msg) => {
              setErrorMsg(null);
              setStatusMsg(msg);
            }}
            onError={(msg) => {
              setStatusMsg(null);
              setErrorMsg(msg);
            }}
          />
        </div>
      </div>
    </div>
  );
}
