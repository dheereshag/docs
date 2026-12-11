"use client";

import { useCallback, useMemo, useState } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { toSafeFileSegment } from "@/lib/candidates/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { deriveOfferDeadline, formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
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
    mode: "onTouched",
  });

  const watched = useWatch({ control });
  const currentCandidateId = watched.candidateId ?? taxhoa.candidateId;

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === currentCandidateId) ?? taxhoa.candidate,
    [candidatesList, currentCandidateId, taxhoa.candidate],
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

  async function exportPdfs(targets: TaxhoaLetterDTO[], targetKey: string): Promise<void> {
    if (targets.length === 0) return;

    setDownloadingTarget(targetKey);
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
        targets.length === 1
          ? `Exported ${targets[0]?.subject ?? "letter"} PDF.`
          : `Exported all ${targets.length} TaxHoa PDFs.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloadingTarget(null);
    }
  }

  const safeName = toSafeFileSegment(selectedCandidate.fullName);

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

        <Button
          type="button"
          onClick={() => exportPdfs(taxhoa.letters, "all")}
          disabled={downloadingTarget !== null || taxhoa.letters.length === 0}
        >
          {downloadingTarget === "all" ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <HugeiconsIcon icon={Download04Icon} data-icon="inline-start" />
          )}
          <span>
            {downloadingTarget === "all"
              ? "Exporting All..."
              : `Export All (${taxhoa.letters.length})`}
          </span>
        </Button>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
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

        <Card className="lg:col-span-5">
          <CardHeader className="border-b">
            <CardTitle className="text-lg font-semibold tracking-tight">
              PDF Letter Exports
            </CardTitle>
            <CardDescription>
              Download individual A4 PDF letters generated directly from the active TaxHoa settings
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {taxhoa.letters.map((letter) => {
              const fileName = `${letter.pdfFilePrefix}${safeName}.pdf`;
              const isBusy = downloadingTarget === letter.slug;
              return (
                <div
                  key={letter.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">{letter.subject}</div>
                    <code className="block truncate font-mono text-xs text-muted-foreground">
                      {fileName}
                    </code>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => exportPdfs([letter], letter.slug)}
                    disabled={downloadingTarget !== null}
                  >
                    {isBusy ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
                    )}
                    <span>{isBusy ? "Building..." : "Download PDF"}</span>
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
