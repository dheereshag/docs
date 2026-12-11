"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Download01Icon, Download04Icon, File02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { updateTaxhoaSettingsAction } from "@/app/actions/taxhoa";
import {
  TAXHOA_FIELD_TO_SECTION,
  TaxhoaConfigForm,
  type TaxhoaSectionKey,
} from "@/components/taxhoa/taxhoa-config-form";
import { TaxhoaLetterPreview } from "@/components/taxhoa/taxhoa-letter-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { toSafeFileSegment } from "@/lib/candidates/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useTaxhoaUiStore } from "@/lib/stores/taxhoa-ui-store";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import { taxhoaSettingsSchema, type TaxhoaSettingsFormValues } from "@/lib/validators/taxhoa";

const TAXHOA_ASSET_PATHS = [
  "/taxhoa/logo.svg",
  "/taxhoa/seal.png",
  "/taxhoa/sign.png",
  "/taxhoa/candidate-sign.png",
] as const;

function toDefaultValues(taxhoa: TaxhoaSettingsDTO): TaxhoaSettingsFormValues {
  return {
    id: taxhoa.id,
    candidateId: taxhoa.candidateId,
    offerDate: taxhoa.offerDate,
    offerDeadline: taxhoa.offerDeadline,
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
  const { activeTaxhoaTab, previewZoom, setActiveTaxhoaTab, setPreviewZoom } = useTaxhoaUiStore();

  useEffect(() => {
    void useTaxhoaUiStore.persist.rehydrate();
  }, []);

  const [localCandidateEdits, setLocalCandidateEdits] = useState<Map<number, CandidateDTO>>(
    () => new Map(),
  );

  const candidatesList = useMemo(() => {
    const merged = new Map(initialCandidates.map((c) => [c.id, c]));
    for (const [id, cand] of localCandidateEdits) {
      merged.set(id, cand);
    }
    return [...merged.values()];
  }, [initialCandidates, localCandidateEdits]);

  const [openSections, setOpenSections] = useState<TaxhoaSectionKey[]>(["candidate", "dates"]);
  const [downloadingMode, setDownloadingMode] = useState<"single" | "all" | null>(null);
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
    mode: "onTouched",
  });

  const watched = useWatch({ control });
  const currentCandidateId = watched.candidateId ?? taxhoa.candidateId;

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === currentCandidateId) ?? taxhoa.candidate,
    [candidatesList, currentCandidateId, taxhoa.candidate],
  );
  const activeLetter = useMemo(
    () => taxhoa.letters.find((l) => l.slug === activeTaxhoaTab) ?? taxhoa.letters[0],
    [taxhoa.letters, activeTaxhoaTab],
  );

  const liveTaxhoa = useMemo<TaxhoaSettingsDTO>(
    () => ({
      ...taxhoa,
      candidateId: selectedCandidate.id,
      candidate: selectedCandidate,
      formattedSalaryInr: formatSalaryInr(selectedCandidate.monthlyCompensationInr),
      offerDate: watched.offerDate ?? taxhoa.offerDate,
      offerDeadline: watched.offerDeadline ?? taxhoa.offerDeadline,
      joiningDate: watched.joiningDate ?? taxhoa.joiningDate,
      relievingDate: watched.relievingDate ?? taxhoa.relievingDate,
      issueDate: watched.issueDate ?? taxhoa.issueDate,
    }),
    [taxhoa, selectedCandidate, watched],
  );

  const handleCandidateUpserted = useCallback(
    (saved: CandidateDTO) => {
      setLocalCandidateEdits((prev) => {
        const next = new Map(prev);
        next.set(saved.id, saved);
        return next;
      });
      setStatusMsg(`Updated candidate "${saved.fullName}".`);
    },
    [setStatusMsg],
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
      successMessage: "TaxHoa settings saved to data/studio.db.",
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
    setErrorMsg("Please review the highlighted TaxHoa fields.");
  }

  async function exportPdfs(mode: "single" | "all"): Promise<void> {
    const targets = mode === "single" ? (activeLetter ? [activeLetter] : []) : taxhoa.letters;
    if (targets.length === 0) return;

    setDownloadingMode(mode);
    setErrorMsg(null);
    try {
      const [{ loadBrowserAssets, loadBrowserTaxhoaFonts }, { buildTaxhoaPdf }] = await Promise.all(
        [import("@/lib/pdf/browser-assets"), import("@/lib/pdf/taxhoa")],
      );
      const [assets, fonts] = await Promise.all([
        loadBrowserAssets([...TAXHOA_ASSET_PATHS]),
        loadBrowserTaxhoaFonts(),
      ]);
      const safeName = toSafeFileSegment(selectedCandidate.fullName);
      for (const letter of targets) {
        const doc = buildTaxhoaPdf({ letter, taxhoa: liveTaxhoa, assets, fonts });
        doc.save(`${letter.pdfFilePrefix}${safeName}.pdf`);
      }
      setStatusMsg(
        mode === "single"
          ? `Exported ${targets[0]?.subject ?? "letter"} PDF.`
          : `Exported all ${targets.length} TaxHoa PDFs.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloadingMode(null);
    }
  }

  const safeName = toSafeFileSegment(selectedCandidate.fullName);
  const safeFileName = `${activeLetter?.pdfFilePrefix ?? "Letter_"}${safeName}.pdf`;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <HugeiconsIcon icon={File02Icon} />
              <span>TaxHoa Studio</span>
            </Badge>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            TaxHoa HR Letters
          </h1>
          <p className="text-sm text-muted-foreground">
            Offer, Experience, and Relieving letters linked to{" "}
            <strong className="font-semibold text-foreground">{selectedCandidate.fullName}</strong>{" "}
            in{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              data/studio.db
            </code>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => exportPdfs("all")}
            disabled={downloadingMode !== null || taxhoa.letters.length === 0}
          >
            {downloadingMode === "all" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={Download04Icon} data-icon="inline-start" />
            )}
            <span>
              {downloadingMode === "all"
                ? "Exporting All..."
                : `Export All (${taxhoa.letters.length})`}
            </span>
          </Button>
          <Button
            type="button"
            size="default"
            onClick={() => exportPdfs("single")}
            disabled={downloadingMode !== null}
          >
            {downloadingMode === "single" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
            )}
            <span>
              {downloadingMode === "single"
                ? "Building PDF..."
                : `Download ${activeLetter?.subject ?? "PDF"}`}
            </span>
          </Button>
        </div>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-12">
        <TaxhoaConfigForm
          control={control}
          errors={errors}
          watchedDates={{
            joiningDate: liveTaxhoa.joiningDate,
            relievingDate: liveTaxhoa.relievingDate,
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

        <TaxhoaLetterPreview
          activeTab={activeTaxhoaTab}
          previewZoom={previewZoom}
          onSelectTab={setActiveTaxhoaTab}
          onChangeZoom={setPreviewZoom}
          activeLetter={activeLetter}
          liveTaxhoa={liveTaxhoa}
          safeFileName={safeFileName}
        />
      </div>
    </div>
  );
}
