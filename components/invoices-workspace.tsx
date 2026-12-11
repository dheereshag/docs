"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Cancel01Icon,
  Download01Icon,
  FloppyDiskIcon,
  PencilEdit02Icon,
  RefreshIcon,
  RotateLeft01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  syncInvoiceFxRatesAction,
  updateInvoiceSettingsAction,
  updateInvoiceSlipAction,
} from "@/app/actions/invoice";
import { CandidateSelector } from "@/components/candidates/candidate-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RhfNumberField, RhfTextField } from "@/components/ui/rhf-fields";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatInrAmount, formatUsdFromInr } from "@/lib/invoice/format";
import { useInvoiceUiStore } from "@/lib/stores/invoice-ui-store";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";
import { cn } from "@/lib/utils";
import {
  invoiceSellerSchema,
  invoiceSettingsSchema,
  invoiceSlipFxSchema,
} from "@/lib/validators/invoice";
import type * as z from "zod";

type SellerFormValues = z.input<typeof invoiceSellerSchema>;
type GeneratorFormValues = z.input<typeof invoiceSettingsSchema>;
type InlineFxValues = z.input<typeof invoiceSlipFxSchema>;

function toGeneratorDefaults(settings: InvoiceSettingsDTO): GeneratorFormValues {
  return {
    id: settings.id,
    candidateId: settings.candidateId,
    slipCount: settings.slipCount,
    lastMonthYear: settings.lastMonthYear,
    lastMonthMonth: settings.lastMonthMonth,
    lastMonthDay: settings.lastMonthDay,
    prefix: settings.prefix,
    baseInvoiceNumber: settings.baseInvoiceNumber,
    minStep: settings.minStep,
    maxStep: settings.maxStep,
  };
}

export function InvoicesWorkspace({
  settings,
  invoices,
  candidates: initialCandidates,
}: {
  settings: InvoiceSettingsDTO;
  invoices: InvoiceSlipDTO[];
  candidates: CandidateDTO[];
}): React.JSX.Element {
  const { selectedInvoiceIndex, setSelectedInvoiceIndex } = useInvoiceUiStore();

  useEffect(() => {
    void useInvoiceUiStore.persist.rehydrate();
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

  const safeIndex = Math.min(selectedInvoiceIndex, Math.max(0, invoices.length - 1));
  const activeSlip = invoices[safeIndex] ?? invoices[0];

  const [activeAction, setActiveAction] = useState<"seller" | "generator" | "fx" | "sync" | null>(
    null,
  );
  const [downloading, setDownloading] = useState(false);
  const [editingFx, setEditingFx] = useState(false);
  const { errorMsg, statusMsg, setErrorMsg, setStatusMsg, clearMessages, run } = useAsyncAction();

  const sellerForm = useForm<SellerFormValues>({
    resolver: zodResolver(invoiceSellerSchema),
    defaultValues: { id: settings.id, candidateId: settings.candidateId },
    mode: "onTouched",
  });

  const generatorForm = useForm<GeneratorFormValues>({
    resolver: zodResolver(invoiceSettingsSchema),
    defaultValues: toGeneratorDefaults(settings),
    mode: "onTouched",
  });

  const fxForm = useForm<InlineFxValues>({
    resolver: zodResolver(invoiceSlipFxSchema),
    defaultValues: { exchangeRate: activeSlip?.exchangeRate ?? 82.15 },
    mode: "onTouched",
  });

  const watchedCandidateId = useWatch({ control: sellerForm.control, name: "candidateId" });
  const watchedGenerator = useWatch({ control: generatorForm.control });

  const selectedCandidate = useMemo(
    () =>
      candidatesList.find((c) => c.id === (watchedCandidateId ?? settings.candidateId)) ??
      settings.candidate,
    [candidatesList, watchedCandidateId, settings.candidateId, settings.candidate],
  );

  const liveSettings: InvoiceSettingsDTO = useMemo(
    () => ({
      ...settings,
      candidateId: selectedCandidate.id,
      candidate: selectedCandidate,
      slipCount:
        typeof watchedGenerator.slipCount === "number" &&
        Number.isFinite(watchedGenerator.slipCount)
          ? watchedGenerator.slipCount
          : settings.slipCount,
      lastMonthYear:
        typeof watchedGenerator.lastMonthYear === "number" &&
        Number.isFinite(watchedGenerator.lastMonthYear)
          ? watchedGenerator.lastMonthYear
          : settings.lastMonthYear,
      lastMonthMonth:
        typeof watchedGenerator.lastMonthMonth === "number" &&
        Number.isFinite(watchedGenerator.lastMonthMonth)
          ? watchedGenerator.lastMonthMonth
          : settings.lastMonthMonth,
      lastMonthDay:
        typeof watchedGenerator.lastMonthDay === "number" &&
        Number.isFinite(watchedGenerator.lastMonthDay)
          ? watchedGenerator.lastMonthDay
          : settings.lastMonthDay,
      prefix: watchedGenerator.prefix ?? settings.prefix,
      baseInvoiceNumber:
        typeof watchedGenerator.baseInvoiceNumber === "number" &&
        Number.isFinite(watchedGenerator.baseInvoiceNumber)
          ? watchedGenerator.baseInvoiceNumber
          : settings.baseInvoiceNumber,
      minStep:
        typeof watchedGenerator.minStep === "number" && Number.isFinite(watchedGenerator.minStep)
          ? watchedGenerator.minStep
          : settings.minStep,
      maxStep:
        typeof watchedGenerator.maxStep === "number" && Number.isFinite(watchedGenerator.maxStep)
          ? watchedGenerator.maxStep
          : settings.maxStep,
    }),
    [settings, selectedCandidate, watchedGenerator],
  );

  function handleCandidateUpserted(saved: CandidateDTO): void {
    setLocalCandidateEdits((prev) => new Map(prev).set(saved.id, saved));
    setStatusMsg(`Updated candidate "${saved.fullName}".`);
  }

  async function onSaveSeller(values: SellerFormValues): Promise<void> {
    clearMessages();
    setActiveAction("seller");
    const currentGen = generatorForm.getValues();
    const res = await run(
      () =>
        updateInvoiceSettingsAction(
          {
            ...currentGen,
            id: settings.id,
            candidateId: values.candidateId,
          },
          false,
        ),
      {
        fallbackError: "Failed to save linked seller.",
        successMessage: "Linked seller saved to data/studio.db.",
      },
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
    const payload: GeneratorFormValues = {
      ...values,
      candidateId: sellerForm.getValues("candidateId"),
    };
    const res = await run(() => updateInvoiceSettingsAction(payload, true), {
      fallbackError: "Failed to regenerate invoice slips.",
      successMessage: "Invoice settings saved & slips regenerated with live FX rates.",
    });
    setActiveAction(null);
    if (res?.ok) {
      generatorForm.reset(payload);
    }
  }

  async function handleSyncFx(): Promise<void> {
    clearMessages();
    setActiveAction("sync");
    await run(() => syncInvoiceFxRatesAction(), {
      fallbackError: "Failed to sync FX rates.",
      successMessage: (result) =>
        `Synced historical FX rates for ${result.updatedCount ?? 0} slips.`,
    });
    setActiveAction(null);
  }

  async function onSaveInlineFx(values: InlineFxValues): Promise<void> {
    if (!activeSlip) return;
    clearMessages();
    setActiveAction("fx");
    const res = await run(
      () =>
        updateInvoiceSlipAction({
          id: activeSlip.id,
          invoiceNo: activeSlip.invoiceNo,
          monthLabel: activeSlip.monthLabel,
          buyer: activeSlip.buyer,
          issueDate: activeSlip.issueDate,
          dueDate: activeSlip.dueDate,
          paymentDate: activeSlip.paymentDate,
          dueDateIso: activeSlip.dueDateIso,
          exchangeRate: values.exchangeRate,
        }),
      {
        fallbackError: "Failed to update FX rate.",
        successMessage: `Updated FX rate for ${activeSlip.monthLabel}.`,
      },
    );
    setActiveAction(null);
    if (res?.ok) {
      fxForm.reset(values);
      setEditingFx(false);
    }
  }

  async function downloadSlips(targets: InvoiceSlipDTO[]): Promise<void> {
    if (targets.length === 0) return;
    setDownloading(true);
    setErrorMsg(null);
    try {
      const { buildInvoicePdf } = await import("@/lib/pdf/invoice");
      for (const slip of targets) {
        const hydratedSlip: InvoiceSlipDTO = {
          ...slip,
          buyer: liveSettings.buyerCompany,
          amountInr: formatInrAmount(selectedCandidate.monthlyCompensationInr),
          amountUsd: formatUsdFromInr(selectedCandidate.monthlyCompensationInr, slip.exchangeRate),
        };
        const doc = buildInvoicePdf({ settings: liveSettings, slip: hydratedSlip });
        doc.save(`Invoice - ${hydratedSlip.buyer} - ${hydratedSlip.dueDateIso}.pdf`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate invoice PDF.");
    } finally {
      setDownloading(false);
    }
  }

  const liveAmountInr = formatInrAmount(selectedCandidate.monthlyCompensationInr);
  const activeAmountUsd = activeSlip
    ? formatUsdFromInr(selectedCandidate.monthlyCompensationInr, activeSlip.exchangeRate)
    : "0.00 USD";

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Contractor Invoices</h1>
          <p className="text-sm text-muted-foreground">
            Monthly contractor invoice slips linked to{" "}
            <strong className="font-medium text-foreground">{selectedCandidate.fullName}</strong> in{" "}
            <code className="font-mono">data/studio.db</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleSyncFx}
            disabled={activeAction === "sync"}
          >
            {activeAction === "sync" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
            )}
            <span>{activeAction === "sync" ? "Syncing FX..." : "Sync FX Rates"}</span>
          </Button>
          <Button
            type="button"
            onClick={() => downloadSlips(invoices)}
            disabled={downloading || invoices.length === 0}
          >
            {downloading ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
            )}
            <span>Download All ({invoices.length})</span>
          </Button>
        </div>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-5">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Seller (Candidate FK) &amp; Fixed Buyer</CardTitle>
              <CardDescription>
                Seller is linked via <code className="font-mono">candidate_id</code>; buyer details
                are fixed in <code className="font-mono">INVOICE_FIXED</code>.
              </CardDescription>
              <CardAction>
                <FormDirtyBadge isDirty={sellerForm.formState.isDirty} />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <form
                onSubmit={sellerForm.handleSubmit(onSaveSeller)}
                noValidate
                className="flex flex-col gap-3"
              >
                <Controller
                  control={sellerForm.control}
                  name="candidateId"
                  render={({ field, fieldState }) => (
                    <CandidateSelector
                      candidates={candidatesList}
                      selectedCandidateId={field.value}
                      onSelectCandidate={field.onChange}
                      onCandidateUpserted={handleCandidateUpserted}
                      label="Seller / Contractor (Candidate FK)"
                      required
                      error={fieldState.error?.message}
                    />
                  )}
                />

                <div className="flex flex-col gap-1 rounded-xl border bg-muted/40 p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">Fixed Buyer</span>
                    <Badge variant="outline">Read-only</Badge>
                  </div>
                  <div className="font-medium text-foreground">{settings.buyerCompany}</div>
                  <div className="text-muted-foreground">{settings.buyerAddress}</div>
                  <div className="text-muted-foreground">
                    Tax ID: <code className="font-mono text-foreground">{settings.buyerTaxId}</code>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => sellerForm.reset()}
                    disabled={!sellerForm.formState.isDirty || activeAction === "seller"}
                  >
                    <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
                    <span>Reset</span>
                  </Button>
                  <Button
                    type="submit"
                    disabled={!sellerForm.formState.isDirty || activeAction === "seller"}
                  >
                    {activeAction === "seller" ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={FloppyDiskIcon} data-icon="inline-start" />
                    )}
                    <span>{activeAction === "seller" ? "Saving..." : "Save Linked Seller"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>Generator Settings</CardTitle>
              <CardDescription>
                Configure slip count, anchor month, and invoice numbering. Fields marked{" "}
                <span className="text-destructive">*</span> are required.
              </CardDescription>
              <CardAction>
                <FormDirtyBadge isDirty={generatorForm.formState.isDirty} />
              </CardAction>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={generatorForm.handleSubmit(onSaveGenerator)}
                noValidate
                className="flex flex-col gap-4"
              >
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <RhfNumberField
                    control={generatorForm.control}
                    name="slipCount"
                    id="inv-count"
                    label="Slip Count"
                    min={1}
                    max={24}
                    required
                  />
                  <RhfNumberField
                    control={generatorForm.control}
                    name="baseInvoiceNumber"
                    id="inv-base"
                    label="Base Invoice #"
                    min={1}
                    required
                  />
                  <RhfNumberField
                    control={generatorForm.control}
                    name="lastMonthYear"
                    id="inv-year"
                    label="Anchor Year"
                    min={2000}
                    max={2100}
                    required
                  />
                  <RhfNumberField
                    control={generatorForm.control}
                    name="lastMonthMonth"
                    id="inv-month"
                    label="Anchor Month"
                    min={1}
                    max={12}
                    required
                  />
                  <RhfNumberField
                    control={generatorForm.control}
                    name="lastMonthDay"
                    id="inv-day"
                    label="Due Day"
                    min={1}
                    max={31}
                    required
                  />
                  <RhfTextField
                    control={generatorForm.control}
                    name="prefix"
                    id="inv-prefix"
                    label="Invoice Prefix"
                    required
                  />
                  <RhfNumberField
                    control={generatorForm.control}
                    name="minStep"
                    id="inv-min-step"
                    label="Min Step"
                    min={1}
                    required
                  />
                  <RhfNumberField
                    control={generatorForm.control}
                    name="maxStep"
                    id="inv-max-step"
                    label="Max Step"
                    min={1}
                    required
                  />
                </FieldGroup>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => generatorForm.reset()}
                    disabled={!generatorForm.formState.isDirty || activeAction === "generator"}
                  >
                    <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
                    <span>Reset</span>
                  </Button>
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={!generatorForm.formState.isDirty || activeAction === "generator"}
                  >
                    {activeAction === "generator" ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
                    )}
                    <span>
                      {activeAction === "generator" ? "Regenerating..." : "Save & Regenerate Slips"}
                    </span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>Stored Monthly Slips</CardTitle>
              <CardDescription>Select a slip to preview or edit its FX rate</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {invoices.map((slip, idx) => (
                <div
                  key={slip.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 transition-colors",
                    idx === safeIndex
                      ? "border-primary bg-muted/60"
                      : "hover:border-muted-foreground/40",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInvoiceIndex(idx);
                      setEditingFx(false);
                    }}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span>{slip.monthLabel}</span>
                      <Badge variant="secondary" className="font-mono">
                        {slip.invoiceNo}
                      </Badge>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {liveAmountInr} &rarr;{" "}
                      {formatUsdFromInr(
                        selectedCandidate.monthlyCompensationInr,
                        slip.exchangeRate,
                      )}{" "}
                      ({slip.rateText})
                    </div>
                  </button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => downloadSlips([slip])}
                  >
                    <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
                    <span>PDF</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          {activeSlip ? (
            <Card>
              <CardHeader className="border-b">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>Live Invoice Preview &mdash; {activeSlip.monthLabel}</CardTitle>
                    <CardDescription>
                      Due {activeSlip.dueDate} &middot; {activeSlip.rateText}
                    </CardDescription>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {editingFx ? (
                      <form
                        onSubmit={fxForm.handleSubmit(onSaveInlineFx)}
                        noValidate
                        className="flex flex-wrap items-start gap-1.5"
                      >
                        <Controller
                          control={fxForm.control}
                          name="exchangeRate"
                          render={({ field, fieldState }) => (
                            <Field
                              data-invalid={Boolean(fieldState.error) || undefined}
                              className="w-32"
                            >
                              <Input
                                aria-label="USD to INR FX rate"
                                aria-invalid={Boolean(fieldState.error) || undefined}
                                type="number"
                                step="0.00001"
                                className="h-7 text-xs"
                                value={
                                  typeof field.value === "number" && Number.isFinite(field.value)
                                    ? String(field.value)
                                    : ""
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  field.onChange(raw.trim() === "" ? Number.NaN : Number(raw));
                                }}
                                onBlur={field.onBlur}
                              />
                              {fieldState.error ? (
                                <FieldError className="text-xs">
                                  {fieldState.error.message}
                                </FieldError>
                              ) : null}
                            </Field>
                          )}
                        />
                        <Button
                          type="submit"
                          size="sm"
                          disabled={!fxForm.formState.isDirty || activeAction === "fx"}
                        >
                          {activeAction === "fx" ? (
                            <Spinner data-icon="inline-start" />
                          ) : (
                            <HugeiconsIcon icon={Tick02Icon} data-icon="inline-start" />
                          )}
                          <span>Save</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            fxForm.reset({ exchangeRate: activeSlip.exchangeRate });
                            setEditingFx(false);
                          }}
                        >
                          <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
                          <span>Cancel</span>
                        </Button>
                      </form>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          fxForm.reset({ exchangeRate: activeSlip.exchangeRate });
                          setEditingFx(true);
                        }}
                      >
                        <HugeiconsIcon icon={PencilEdit02Icon} data-icon="inline-start" />
                        <span>Edit FX</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => downloadSlips([activeSlip])}
                      disabled={downloading}
                    >
                      {downloading ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
                      )}
                      <span>Download PDF</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="overflow-x-auto p-3 sm:p-6">
                <div className="min-w-[540px] rounded-lg border bg-white p-5 text-xs text-zinc-900 shadow-xs sm:p-7">
                  <div className="mb-6 text-sm font-bold tracking-[0.35em] text-zinc-500 uppercase">
                    I N V O I C E
                  </div>

                  <div className="mb-6 grid grid-cols-3 gap-4">
                    <div>
                      <div className="mb-1 font-bold text-black">Seller</div>
                      <div>{selectedCandidate.fullName}</div>
                      <div>{selectedCandidate.addressLine1}</div>
                      <div>
                        {selectedCandidate.city}, {selectedCandidate.pinCode}
                      </div>
                      <div>Tax ID: {selectedCandidate.taxId}</div>
                    </div>
                    <div>
                      <div className="mb-1 font-bold text-black">Buyer</div>
                      <div>{settings.buyerCompany}</div>
                      <div>{settings.buyerAddress}</div>
                      <div>Tax ID: {settings.buyerTaxId}</div>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <div>
                        <span className="font-bold">No.</span> {activeSlip.invoiceNo}
                      </div>
                      <div>
                        <span className="font-bold">Issue Date:</span> {activeSlip.issueDate}
                      </div>
                      <div>
                        <span className="font-bold">Due Date:</span> {activeSlip.dueDate}
                      </div>
                    </div>
                  </div>

                  <div className="mb-5 grid grid-cols-3 gap-4">
                    <div>
                      <div className="font-bold">Contract</div>
                      <div>Traditional</div>
                    </div>
                    <div>
                      <div className="font-bold">Scope</div>
                      <div>{selectedCandidate.role}</div>
                    </div>
                  </div>

                  <div className="mb-5">
                    <div className="grid grid-cols-3 border-b border-zinc-800 pb-1 text-[10px] font-bold uppercase">
                      <div>Item</div>
                      <div>Amount (INR)</div>
                      <div className="text-right">Amount</div>
                    </div>
                    <div className="grid grid-cols-3 pt-2">
                      <div className="font-semibold">{selectedCandidate.role}</div>
                      <div>{liveAmountInr}</div>
                      <div className="text-right">{activeAmountUsd}</div>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="border-b border-zinc-800 pb-1 text-[10px] font-bold uppercase">
                      Exchange Rate
                    </div>
                    <div className="grid grid-cols-3 pt-2">
                      <div>USD to INR</div>
                      <div className="col-span-2">{activeSlip.rateText}</div>
                    </div>
                  </div>

                  <div className="mb-4 flex overflow-hidden rounded">
                    <div className="flex flex-[58%] items-center justify-between bg-[#ededed] px-5 py-3">
                      <div>
                        <div className="text-[9px] text-zinc-500 uppercase">Subtotal</div>
                        <div className="text-base font-bold">{activeAmountUsd}</div>
                      </div>
                      <div className="text-sm">+</div>
                      <div>
                        <div className="text-[9px] text-zinc-500 uppercase">Tax (%)</div>
                        <div className="text-base font-bold">0.00 USD</div>
                      </div>
                    </div>
                    <div className="flex-[42%] bg-[#b5b5b5] px-5 py-3 text-right">
                      <div className="text-[9px] text-zinc-700 uppercase">Total</div>
                      <div className="text-base font-bold">{activeAmountUsd}</div>
                    </div>
                  </div>

                  <div className="mb-3 bg-[#f2f2f2] px-3 py-1.5 font-bold">Notes:</div>
                  <div className="mb-6">
                    <span className="mr-4 font-bold">Contractor payment date:</span>
                    <span className="text-zinc-600">{activeSlip.paymentDate}</span>
                  </div>

                  <Separator className="mb-3 bg-zinc-200" />
                  <div className="text-[9px] text-zinc-500">{settings.companyAddress}</div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
