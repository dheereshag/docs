"use client";

import { useMemo, useState } from "react";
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
import { DatePickerField } from "@/components/ui/date-picker";
import { FormDirtyBadge } from "@/components/ui/dirty-badge";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RhfNumberField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatInrAmount, formatUsdFromInr } from "@/lib/invoice/format";
import { formatTaxhoaDate, parseTaxhoaDate } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";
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
  };
}

function formatAnchorDateString(year: number, month: number, day: number): string {
  const safeYear = Number.isInteger(year) && year >= 2000 && year <= 2100 ? year : 2026;
  const safeMonth = Number.isInteger(month) && month >= 1 && month <= 12 ? month : 1;
  const maxDay = new Date(safeYear, safeMonth, 0).getDate();
  const safeDay = Number.isInteger(day) ? Math.min(Math.max(1, day), maxDay) : 1;
  return formatTaxhoaDate(new Date(safeYear, safeMonth - 1, safeDay));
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

  const [activeAction, setActiveAction] = useState<"seller" | "generator" | "fx" | "sync" | null>(
    null,
  );
  const [downloading, setDownloading] = useState(false);
  const [editingSlipId, setEditingSlipId] = useState<number | null>(null);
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
    defaultValues: { exchangeRate: invoices[0]?.exchangeRate ?? 82.15 },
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

  const anchorDateValue = formatAnchorDateString(
    watchedGenerator.lastMonthYear ?? settings.lastMonthYear,
    watchedGenerator.lastMonthMonth ?? settings.lastMonthMonth,
    watchedGenerator.lastMonthDay ?? settings.lastMonthDay,
  );

  const anchorDateError =
    generatorForm.formState.errors.lastMonthYear?.message ??
    generatorForm.formState.errors.lastMonthMonth?.message ??
    generatorForm.formState.errors.lastMonthDay?.message;

  function handleAnchorDateChange(formattedDate: string): void {
    const parsed = parseTaxhoaDate(formattedDate);
    if (!parsed) return;
    generatorForm.setValue("lastMonthYear", parsed.getFullYear(), {
      shouldDirty: true,
      shouldValidate: true,
    });
    generatorForm.setValue("lastMonthMonth", parsed.getMonth() + 1, {
      shouldDirty: true,
      shouldValidate: true,
    });
    generatorForm.setValue("lastMonthDay", parsed.getDate(), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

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
      successMessage: "Invoice settings saved & slips regenerated from latest DB invoice number.",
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

  async function onSaveInlineFx(slip: InvoiceSlipDTO, values: InlineFxValues): Promise<void> {
    clearMessages();
    setActiveAction("fx");
    const res = await run(
      () =>
        updateInvoiceSlipAction({
          id: slip.id,
          invoiceNo: slip.invoiceNo,
          monthLabel: slip.monthLabel,
          buyer: slip.buyer,
          issueDate: slip.issueDate,
          dueDate: slip.dueDate,
          paymentDate: slip.paymentDate,
          dueDateIso: slip.dueDateIso,
          exchangeRate: values.exchangeRate,
        }),
      {
        fallbackError: "Failed to update FX rate.",
        successMessage: `Updated FX rate for ${slip.monthLabel}.`,
      },
    );
    setActiveAction(null);
    if (res?.ok) {
      fxForm.reset(values);
      setEditingSlipId(null);
    }
  }

  async function downloadSlips(targets: InvoiceSlipDTO[]): Promise<void> {
    if (targets.length === 0) return;
    setDownloading(true);
    setErrorMsg(null);
    try {
      const { buildInvoicePdf } = await import("@/lib/pdf/invoice");
      const hydratedSettings: InvoiceSettingsDTO = {
        ...settings,
        candidateId: selectedCandidate.id,
        candidate: selectedCandidate,
      };
      for (const slip of targets) {
        const hydratedSlip: InvoiceSlipDTO = {
          ...slip,
          buyer: settings.buyerCompany,
          amountInr: formatInrAmount(selectedCandidate.monthlyCompensationInr),
          amountUsd: formatUsdFromInr(selectedCandidate.monthlyCompensationInr, slip.exchangeRate),
        };
        const doc = buildInvoicePdf({ settings: hydratedSettings, slip: hydratedSlip });
        doc.save(`Invoice - ${hydratedSlip.buyer} - ${hydratedSlip.dueDateIso}.pdf`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate invoice PDF.");
    } finally {
      setDownloading(false);
    }
  }

  const liveAmountInr = formatInrAmount(selectedCandidate.monthlyCompensationInr);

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
                Pick slip count and anchor due date. Fields marked{" "}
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
                  <DatePickerField
                    id="inv-anchor-date"
                    label="Anchor Due Date"
                    value={anchorDateValue}
                    onChange={handleAnchorDateChange}
                    error={anchorDateError}
                    required
                  />
                </FieldGroup>

                <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                  <Badge variant="outline" className="font-mono">
                    Prefix: {settings.prefix}
                  </Badge>
                  <Badge variant="outline" className="font-mono">
                    Step: {settings.minStep.toLocaleString("en-IN")}–
                    {settings.maxStep.toLocaleString("en-IN")}
                  </Badge>
                  <span>Base # auto-derived from last DB invoice</span>
                </div>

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
        </div>

        <Card className="lg:col-span-7">
          <CardHeader className="border-b">
            <CardTitle>Stored Monthly Slips</CardTitle>
            <CardDescription>
              Edit individual FX rates or download PDFs directly for any month
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {invoices.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No invoice slips generated yet.
              </div>
            ) : (
              invoices.map((slip) => {
                const isEditingThis = editingSlipId === slip.id;
                return (
                  <div
                    key={slip.id}
                    className="flex flex-col gap-2.5 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        <span>{slip.monthLabel}</span>
                        <Badge variant="secondary" className="font-mono">
                          {slip.invoiceNo}
                        </Badge>
                        <Badge variant="outline" className="font-mono text-xs">
                          Due {slip.dueDate}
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
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isEditingThis ? (
                        <form
                          onSubmit={fxForm.handleSubmit((values) => onSaveInlineFx(slip, values))}
                          noValidate
                          className="flex flex-wrap items-start gap-1.5"
                        >
                          <Controller
                            control={fxForm.control}
                            name="exchangeRate"
                            render={({ field, fieldState }) => (
                              <Field
                                data-invalid={Boolean(fieldState.error) || undefined}
                                className="w-28"
                              >
                                <Input
                                  aria-label={`USD to INR FX rate for ${slip.monthLabel}`}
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
                              fxForm.reset({ exchangeRate: slip.exchangeRate });
                              setEditingSlipId(null);
                            }}
                          >
                            <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
                            <span>Cancel</span>
                          </Button>
                        </form>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              fxForm.reset({ exchangeRate: slip.exchangeRate });
                              setEditingSlipId(slip.id);
                            }}
                          >
                            <HugeiconsIcon icon={PencilEdit02Icon} data-icon="inline-start" />
                            <span>Edit FX</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => downloadSlips([slip])}
                            disabled={downloading}
                          >
                            <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
                            <span>PDF</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
