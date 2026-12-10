"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download01Icon,
  Download04Icon,
  File02Icon,
  TextFontIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { updateTaxhoaSettingsAction } from "@/app/actions/taxhoa";
import {
  TAXHOA_FIELD_TO_SECTION,
  TaxhoaConfigForm,
  type TaxhoaFormState,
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
import { taxhoaSettingsSchema } from "@/lib/validators/taxhoa";

const TAXHOA_ASSET_PATHS = [
  "/taxhoa/logo.svg",
  "/taxhoa/seal.png",
  "/taxhoa/sign.png",
  "/taxhoa/candidate-sign.png",
] as const;

function parseBenefitsLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function toInitialFormState(taxhoa: TaxhoaSettingsDTO): TaxhoaFormState {
  return {
    candidateId: taxhoa.candidateId,
    company: taxhoa.company,
    companyShort: taxhoa.companyShort,
    founderName: taxhoa.founderName,
    founderTitle: taxhoa.founderTitle,
    offerDate: taxhoa.offerDate,
    offerDeadline: taxhoa.offerDeadline,
    joiningDate: taxhoa.joiningDate,
    relievingDate: taxhoa.relievingDate,
    issueDate: taxhoa.issueDate,
    brandTagline: taxhoa.brandTagline,
    orgAddress: taxhoa.orgAddress,
    supportEmail: taxhoa.supportEmail,
    workingHours: taxhoa.workingHours,
    benefitsText: taxhoa.benefits.join("\n"),
    employmentTerms: taxhoa.employmentTerms,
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

  const [savedSnapshot, setSavedSnapshot] = useState<TaxhoaFormState>(() =>
    toInitialFormState(taxhoa),
  );
  const [form, setForm] = useState<TaxhoaFormState>(() => toInitialFormState(taxhoa));
  const [openSections, setOpenSections] = useState<TaxhoaSectionKey[]>(["candidate", "employment"]);
  const [downloadingMode, setDownloadingMode] = useState<"single" | "all" | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const {
    pending: saving,
    errorMsg,
    statusMsg,
    setErrorMsg,
    setStatusMsg,
    clearMessages,
    run,
  } = useAsyncAction();

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === form.candidateId) ?? taxhoa.candidate,
    [candidatesList, form.candidateId, taxhoa.candidate],
  );
  const activeLetter = useMemo(
    () => taxhoa.letters.find((l) => l.slug === activeTaxhoaTab) ?? taxhoa.letters[0],
    [taxhoa.letters, activeTaxhoaTab],
  );
  const parsedBenefits = useMemo(() => parseBenefitsLines(form.benefitsText), [form.benefitsText]);

  const isDirty = useMemo(
    () =>
      (Object.keys(savedSnapshot) as Array<keyof TaxhoaFormState>).some(
        (key) => form[key] !== savedSnapshot[key],
      ),
    [form, savedSnapshot],
  );

  const liveTaxhoa = useMemo<TaxhoaSettingsDTO>(
    () => ({
      ...taxhoa,
      candidateId: selectedCandidate.id,
      candidate: selectedCandidate,
      formattedSalaryInr: formatSalaryInr(selectedCandidate.monthlyCompensationInr),
      company: form.company,
      companyShort: form.companyShort,
      founderName: form.founderName,
      founderTitle: form.founderTitle,
      offerDate: form.offerDate,
      offerDeadline: form.offerDeadline,
      joiningDate: form.joiningDate,
      relievingDate: form.relievingDate,
      issueDate: form.issueDate,
      brandTagline: form.brandTagline,
      orgAddress: form.orgAddress,
      supportEmail: form.supportEmail,
      workingHours: form.workingHours,
      benefits: parsedBenefits,
      employmentTerms: form.employmentTerms,
    }),
    [taxhoa, selectedCandidate, form, parsedBenefits],
  );

  const updateField = useCallback(
    <K extends keyof TaxhoaFormState>(key: K, value: TaxhoaFormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      const errorKey = key === "benefitsText" ? "benefits" : key;
      setFieldErrors((prev) => {
        if (!prev[errorKey]) return prev;
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    },
    [],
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
    setForm(savedSnapshot);
    setFieldErrors({});
    clearMessages();
    setStatusMsg("Reverted unsaved changes.");
  }, [savedSnapshot, clearMessages, setStatusMsg]);

  async function handleSave(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    clearMessages();

    const payload = {
      id: taxhoa.id,
      candidateId: form.candidateId,
      company: form.company,
      companyShort: form.companyShort,
      founderName: form.founderName,
      founderTitle: form.founderTitle,
      offerDate: form.offerDate,
      offerDeadline: form.offerDeadline,
      joiningDate: form.joiningDate,
      relievingDate: form.relievingDate,
      issueDate: form.issueDate,
      brandTagline: form.brandTagline,
      orgAddress: form.orgAddress,
      supportEmail: form.supportEmail,
      workingHours: form.workingHours,
      benefits: parsedBenefits,
      employmentTerms: form.employmentTerms,
      pdfAuthor: taxhoa.pdfAuthor,
      pdfCreator: taxhoa.pdfCreator,
      pdfProducer: taxhoa.pdfProducer,
    };

    const clientCheck = taxhoaSettingsSchema.safeParse(payload);
    if (!clientCheck.success) {
      const nextErrors: Record<string, string> = {};
      const sectionsToOpen = new Set<TaxhoaSectionKey>();
      for (const issue of clientCheck.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
        const section = TAXHOA_FIELD_TO_SECTION[key];
        if (section) sectionsToOpen.add(section);
      }
      setFieldErrors(nextErrors);
      setOpenSections((prev) => [...new Set([...prev, ...sectionsToOpen])]);
      setErrorMsg(clientCheck.error.issues[0]?.message ?? "Please fix highlighted fields.");
      return;
    }

    setFieldErrors({});
    const res = await run(() => updateTaxhoaSettingsAction(payload), {
      fallbackError: "Failed to save TaxHoa settings.",
      successMessage: "TaxHoa settings saved to data/studio.db.",
    });
    if (res?.ok) {
      setSavedSnapshot(form);
    }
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
          ? `Exported ${targets[0]?.subject ?? "letter"} PDF with EB Garamond & Inter.`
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1.5">
              <HugeiconsIcon icon={File02Icon} />
              <span>TaxHoa Studio</span>
            </Badge>
            <Badge variant="outline" className="gap-1.5">
              <HugeiconsIcon icon={TextFontIcon} />
              <span>EB Garamond + Inter</span>
            </Badge>
          </div>
          <h1 className="taxhoa-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            TaxHoa HR Letters
          </h1>
          <p className="text-sm text-muted-foreground">
            Executive Offer, Experience, and Relieving letters linked to{" "}
            <strong className="font-semibold text-foreground">{selectedCandidate.fullName}</strong>{" "}
            in{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
              data/studio.db
            </code>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="lg"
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
            size="lg"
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

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <TaxhoaConfigForm
          form={form}
          candidates={candidatesList}
          selectedCandidate={selectedCandidate}
          parsedBenefitsCount={parsedBenefits.length}
          isDirty={isDirty}
          saving={saving}
          openSections={openSections}
          fieldErrors={fieldErrors}
          onChangeOpenSections={setOpenSections}
          onUpdateField={updateField}
          onCandidateUpserted={handleCandidateUpserted}
          onReset={handleReset}
          onSubmit={handleSave}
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
