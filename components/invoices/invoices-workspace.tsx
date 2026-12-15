"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { syncInvoiceFxRatesAction, updateInvoiceSettingsAction } from "@/app/actions/invoice";
import {
  InvoiceContractorCard,
  type SellerFormValues,
} from "@/components/invoices/invoice-contractor-card";
import {
  exportInvoiceSlipsPdf,
  formatAnchorDateString,
  toGeneratorDefaults,
} from "@/components/invoices/invoice-export";
import { InvoiceHeader } from "@/components/invoices/invoice-header";
import {
  InvoiceScheduleCard,
  type GeneratorFormValues,
} from "@/components/invoices/invoice-schedule-card";
import { InvoiceSlipsCard } from "@/components/invoices/invoice-slips-card";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { useMergedCandidates } from "@/lib/hooks/use-merged-candidates";
import { parseTaxhoaDate } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";
import { invoiceSellerSchema, invoiceSettingsSchema } from "@/lib/validators/invoice";

export function InvoicesWorkspace({
  settings,
  invoices,
  candidates: initialCandidates,
}: {
  settings: InvoiceSettingsDTO;
  invoices: InvoiceSlipDTO[];
  candidates: CandidateDTO[];
}): React.JSX.Element {
  const [activeAction, setActiveAction] = useState<"seller" | "generator" | "sync" | null>(null);
  const [downloadingTarget, setDownloadingTarget] = useState<number | "all" | null>(null);
  const { errorMsg, statusMsg, setErrorMsg, setStatusMsg, clearMessages, run } = useAsyncAction();

  const sellerForm = useForm<SellerFormValues>({
    resolver: zodResolver(invoiceSellerSchema),
    defaultValues: { id: settings.id, candidateId: settings.candidateId },
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const generatorForm = useForm<GeneratorFormValues>({
    resolver: zodResolver(invoiceSettingsSchema),
    defaultValues: toGeneratorDefaults(settings),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const watchedCandidateId = useWatch({ control: sellerForm.control, name: "candidateId" });
  const watchedGenerator = useWatch({ control: generatorForm.control });
  const { candidatesList, selectedCandidate, handleCandidateUpserted } = useMergedCandidates(
    initialCandidates,
    watchedCandidateId ?? settings.candidateId,
    settings.candidate,
    (msg) => setStatusMsg(msg),
  );

  const activeAnchorYear = watchedGenerator.lastMonthYear ?? settings.lastMonthYear;
  const activeAnchorMonth = watchedGenerator.lastMonthMonth ?? settings.lastMonthMonth;
  const activeAnchorDay = watchedGenerator.lastMonthDay ?? settings.lastMonthDay;

  const hasPendingAnchorChange =
    activeAnchorYear !== settings.lastMonthYear ||
    activeAnchorMonth !== settings.lastMonthMonth ||
    activeAnchorDay !== settings.lastMonthDay;

  const anchorDateError =
    generatorForm.formState.errors.lastMonthYear?.message ??
    generatorForm.formState.errors.lastMonthMonth?.message ??
    generatorForm.formState.errors.lastMonthDay?.message;

  function handleAnchorDateChange(formattedDate: string): void {
    const parsed = parseTaxhoaDate(formattedDate);
    if (!parsed) return;
    generatorForm.setValue("lastMonthYear", parsed.getFullYear(), { shouldDirty: true });
    generatorForm.setValue("lastMonthMonth", parsed.getMonth() + 1, { shouldDirty: true });
    generatorForm.setValue("lastMonthDay", parsed.getDate(), { shouldDirty: true });
  }

  async function onSaveSeller(values: SellerFormValues): Promise<void> {
    clearMessages();
    setActiveAction("seller");
    const currentGen = generatorForm.getValues();
    const res = await run(
      () =>
        updateInvoiceSettingsAction(
          { ...currentGen, id: settings.id, candidateId: values.candidateId },
          false,
        ),
      { fallbackError: "Failed to save contractor.", successMessage: "Contractor updated." },
    );
    setActiveAction(null);
    if (res?.ok) {
      sellerForm.reset(values);
      generatorForm.setValue("candidateId", values.candidateId, { shouldDirty: false });
    }
  }

  async function onSaveGenerator(values: GeneratorFormValues): Promise<void> {
    clearMessages();
    setActiveAction("generator");
    const payload = { ...values, candidateId: sellerForm.getValues("candidateId") };
    const res = await run(() => updateInvoiceSettingsAction(payload, true), {
      fallbackError: "Failed to regenerate invoice slips.",
      successMessage: "Invoice slips regenerated with random 1-4 day payment dates.",
    });
    setActiveAction(null);
    if (res?.ok) generatorForm.reset(payload);
  }

  async function handleSyncFx(): Promise<void> {
    clearMessages();
    setActiveAction("sync");
    await run(() => syncInvoiceFxRatesAction(), {
      fallbackError: "Failed to sync FX rates.",
      successMessage: (result) => `Synced exchange rates for ${result.updatedCount ?? 0} slips.`,
    });
    setActiveAction(null);
  }

  async function downloadSlips(targets: InvoiceSlipDTO[], key: number | "all"): Promise<void> {
    if (targets.length === 0) return;
    setDownloadingTarget(key);
    setErrorMsg(null);
    try {
      const msg = await exportInvoiceSlipsPdf({
        targets,
        settings,
        candidate: selectedCandidate,
      });
      setStatusMsg(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate invoice PDF.");
    } finally {
      setDownloadingTarget(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <InvoiceHeader
        candidateFullName={selectedCandidate.fullName}
        slipCount={invoices.length}
        syncingFx={activeAction === "sync"}
        downloadingAll={downloadingTarget === "all"}
        downloadingAny={downloadingTarget !== null}
        onSyncFx={handleSyncFx}
        onExportAll={() => downloadSlips(invoices, "all")}
      />

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-4">
          <InvoiceContractorCard
            form={sellerForm}
            candidates={candidatesList}
            saving={activeAction === "seller"}
            onCandidateUpserted={handleCandidateUpserted}
            onSubmit={onSaveSeller}
          />
          <InvoiceScheduleCard
            form={generatorForm}
            anchorDateValue={formatAnchorDateString(
              activeAnchorYear,
              activeAnchorMonth,
              activeAnchorDay,
            )}
            anchorDateError={anchorDateError}
            canRegenerate={generatorForm.formState.isDirty || hasPendingAnchorChange}
            regenerating={activeAction === "generator"}
            onAnchorDateChange={handleAnchorDateChange}
            onReset={() => generatorForm.reset(toGeneratorDefaults(settings))}
            onSubmit={onSaveGenerator}
          />
        </div>

        <InvoiceSlipsCard
          invoices={invoices}
          monthlyCompensationInr={selectedCandidate.monthlyCompensationInr}
          downloadingTarget={downloadingTarget}
          onDownloadSlip={(slip) => downloadSlips([slip], slip.id)}
        />
      </div>
    </div>
  );
}
