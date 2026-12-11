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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PdfExportHeaderButton, PdfExportRow } from "@/components/ui/pdf-export";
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

function getLetterSubtitle(letter: TaxhoaLetterDTO, taxhoa: TaxhoaSettingsDTO): string {
  if (letter.slug === "offer") {
    return `Offer dated ${taxhoa.offerDate}`;
  }
  if (letter.slug === "experience") {
    return `Issued ${taxhoa.issueDate}`;
  }
  return `Relieved ${taxhoa.relievingDate}`;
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
    mode: "onSubmit",
    reValidateMode: "onSubmit",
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
          : `Exported ${targets.length} TaxHoa PDFs.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloadingTarget(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            TaxHoa HR Letters
          </h1>
          <p className="text-sm text-muted-foreground">
            Offer, Experience, and Relieving letters for{" "}
            <strong className="font-medium text-foreground">{selectedCandidate.fullName}</strong>.
          </p>
        </div>

        <PdfExportHeaderButton
          count={taxhoa.letters.length}
          loading={downloadingTarget === "all"}
          disabled={downloadingTarget !== null || taxhoa.letters.length === 0}
          onClick={() => exportPdfs(taxhoa.letters, "all")}
        />
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-5 lg:grid-cols-12">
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

        <Card className="lg:col-span-7">
          <CardHeader className="border-b">
            <CardTitle className="text-lg font-semibold tracking-tight">PDF Exports</CardTitle>
            <CardDescription>
              Export individual HR letters for {selectedCandidate.fullName}.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {taxhoa.letters.map((letter) => (
              <PdfExportRow
                key={letter.id}
                title={letter.subject}
                subtitle={getLetterSubtitle(letter, liveTaxhoa)}
                loading={downloadingTarget === letter.slug}
                disabled={downloadingTarget !== null}
                onExport={() => exportPdfs([letter], letter.slug)}
              />
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
