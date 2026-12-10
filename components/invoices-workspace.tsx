"use client";

import { useEffect, useMemo, useState } from "react";
import { Download01Icon, RefreshIcon } from "@hugeicons/core-free-icons";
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
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatInrAmount, formatUsdFromInr } from "@/lib/invoice/format";
import { useInvoiceUiStore } from "@/lib/stores/invoice-ui-store";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { InvoiceSettingsDTO, InvoiceSlipDTO } from "@/lib/types/invoice";
import { cn } from "@/lib/utils";

function positiveOr(raw: string, fallback: number): number {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : fallback;
}

function toStrictNumber(raw: string): number {
  return raw.trim() === "" ? Number.NaN : Number(raw);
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

  const [cfg, setCfg] = useState({
    candidateId: settings.candidateId,
    buyerCompany: settings.buyerCompany,
    buyerAddress: settings.buyerAddress,
    buyerTaxId: settings.buyerTaxId,
    slipCount: String(settings.slipCount),
    lastMonthYear: String(settings.lastMonthYear),
    lastMonthMonth: String(settings.lastMonthMonth),
    lastMonthDay: String(settings.lastMonthDay),
    prefix: settings.prefix,
    baseInvoiceNumber: String(settings.baseInvoiceNumber),
    minStep: String(settings.minStep),
    maxStep: String(settings.maxStep),
    fallbackExchangeRate: String(settings.fallbackExchangeRate),
  });
  const [syncing, setSyncing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [editingFx, setEditingFx] = useState(false);
  const [fxDraft, setFxDraft] = useState("");
  const { pending: saving, errorMsg, statusMsg, setErrorMsg, setStatusMsg, run } = useAsyncAction();

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === cfg.candidateId) ?? settings.candidate,
    [candidatesList, cfg.candidateId, settings.candidate],
  );

  const liveSettings: InvoiceSettingsDTO = useMemo(
    () => ({
      ...settings,
      candidateId: selectedCandidate.id,
      candidate: selectedCandidate,
      buyerCompany: cfg.buyerCompany,
      buyerAddress: cfg.buyerAddress,
      buyerTaxId: cfg.buyerTaxId,
      slipCount: positiveOr(cfg.slipCount, settings.slipCount),
      lastMonthYear: positiveOr(cfg.lastMonthYear, settings.lastMonthYear),
      lastMonthMonth: positiveOr(cfg.lastMonthMonth, settings.lastMonthMonth),
      lastMonthDay: positiveOr(cfg.lastMonthDay, settings.lastMonthDay),
      prefix: cfg.prefix,
      baseInvoiceNumber: positiveOr(cfg.baseInvoiceNumber, settings.baseInvoiceNumber),
      minStep: positiveOr(cfg.minStep, settings.minStep),
      maxStep: positiveOr(cfg.maxStep, settings.maxStep),
      fallbackExchangeRate: positiveOr(cfg.fallbackExchangeRate, settings.fallbackExchangeRate),
    }),
    [settings, selectedCandidate, cfg],
  );

  function handleCandidateUpserted(saved: CandidateDTO): void {
    setLocalCandidateEdits((prev) => {
      const next = new Map(prev);
      next.set(saved.id, saved);
      return next;
    });
    setStatusMsg(`Updated candidate "${saved.fullName}".`);
  }

  async function saveSettings(regenerateSlips: boolean): Promise<void> {
    const payload = {
      ...settings,
      candidateId: cfg.candidateId,
      buyerCompany: cfg.buyerCompany,
      buyerAddress: cfg.buyerAddress,
      buyerTaxId: cfg.buyerTaxId,
      slipCount: toStrictNumber(cfg.slipCount),
      lastMonthYear: toStrictNumber(cfg.lastMonthYear),
      lastMonthMonth: toStrictNumber(cfg.lastMonthMonth),
      lastMonthDay: toStrictNumber(cfg.lastMonthDay),
      prefix: cfg.prefix,
      baseInvoiceNumber: toStrictNumber(cfg.baseInvoiceNumber),
      minStep: toStrictNumber(cfg.minStep),
      maxStep: toStrictNumber(cfg.maxStep),
      fallbackExchangeRate: toStrictNumber(cfg.fallbackExchangeRate),
    };
    await run(() => updateInvoiceSettingsAction(payload, regenerateSlips), {
      fallbackError: "Failed to save invoice settings.",
      successMessage: regenerateSlips
        ? "Invoice settings saved & slips regenerated."
        : "Linked candidate & buyer settings saved to data/studio.db.",
    });
  }

  async function handleSyncFx(): Promise<void> {
    setSyncing(true);
    await run(() => syncInvoiceFxRatesAction(), {
      fallbackError: "Failed to sync FX rates.",
      successMessage: (result) => `Synced ECB FX rates for ${result.updatedCount ?? 0} slips.`,
    });
    setSyncing(false);
  }

  async function handleSaveInlineFx(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    if (!activeSlip) return;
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
          exchangeRate: toStrictNumber(fxDraft),
        }),
      {
        fallbackError: "Failed to update FX rate.",
        successMessage: `Updated FX rate for ${activeSlip.monthLabel}.`,
      },
    );
    if (res?.ok) {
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contractor Invoices</h1>
          <p className="text-sm text-muted-foreground">
            Monthly contractor invoice slips linked to{" "}
            <strong className="font-medium text-foreground">{selectedCandidate.fullName}</strong> in{" "}
            <code className="font-mono">data/studio.db</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleSyncFx} disabled={syncing}>
            {syncing ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
            )}
            <span>{syncing ? "Syncing ECB FX..." : "Sync ECB FX Rates"}</span>
          </Button>
          <Button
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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Seller (Candidate FK) &amp; Buyer</CardTitle>
              <CardDescription>
                Seller profile is shared via <code className="font-mono">candidate_id</code> in{" "}
                <code className="font-mono">data/studio.db</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <CandidateSelector
                candidates={candidatesList}
                selectedCandidateId={cfg.candidateId}
                onSelectCandidate={(candidateId) => setCfg((prev) => ({ ...prev, candidateId }))}
                onCandidateUpserted={handleCandidateUpserted}
                label="Seller / Contractor (Candidate FK)"
              />

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveSettings(false);
                }}
              >
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    id="inv-buyer"
                    label="Buyer Company"
                    value={cfg.buyerCompany}
                    onChange={(e) => setCfg((prev) => ({ ...prev, buyerCompany: e.target.value }))}
                    required
                  />
                  <FormField
                    id="inv-buyer-tax"
                    label="Buyer Tax ID"
                    value={cfg.buyerTaxId}
                    onChange={(e) => setCfg((prev) => ({ ...prev, buyerTaxId: e.target.value }))}
                    required
                  />
                  <FormField
                    id="inv-buyer-addr"
                    label="Buyer Address"
                    value={cfg.buyerAddress}
                    onChange={(e) => setCfg((prev) => ({ ...prev, buyerAddress: e.target.value }))}
                    containerClassName="sm:col-span-2"
                    required
                  />
                  <div className="flex justify-end sm:col-span-2">
                    <Button type="submit" disabled={saving}>
                      {saving ? <Spinner data-icon="inline-start" /> : null}
                      <span>{saving ? "Saving..." : "Save Linked Seller & Buyer"}</span>
                    </Button>
                  </div>
                </FieldGroup>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generator Settings</CardTitle>
              <CardDescription>
                Configure slip count, last month anchor, and base number
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveSettings(true);
                }}
              >
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    id="inv-count"
                    label="Slip Count"
                    type="number"
                    min={1}
                    max={24}
                    value={cfg.slipCount}
                    onChange={(e) => setCfg((prev) => ({ ...prev, slipCount: e.target.value }))}
                  />
                  <FormField
                    id="inv-base"
                    label="Base Invoice #"
                    type="number"
                    value={cfg.baseInvoiceNumber}
                    onChange={(e) =>
                      setCfg((prev) => ({ ...prev, baseInvoiceNumber: e.target.value }))
                    }
                  />
                  <FormField
                    id="inv-year"
                    label="Anchor Year"
                    type="number"
                    value={cfg.lastMonthYear}
                    onChange={(e) => setCfg((prev) => ({ ...prev, lastMonthYear: e.target.value }))}
                  />
                  <FormField
                    id="inv-month"
                    label="Anchor Month"
                    type="number"
                    min={1}
                    max={12}
                    value={cfg.lastMonthMonth}
                    onChange={(e) =>
                      setCfg((prev) => ({ ...prev, lastMonthMonth: e.target.value }))
                    }
                  />
                  <FormField
                    id="inv-day"
                    label="Due Day"
                    type="number"
                    min={1}
                    max={31}
                    value={cfg.lastMonthDay}
                    onChange={(e) => setCfg((prev) => ({ ...prev, lastMonthDay: e.target.value }))}
                  />
                  <FormField
                    id="inv-fx"
                    label="Fallback FX"
                    type="number"
                    step="0.00001"
                    value={cfg.fallbackExchangeRate}
                    onChange={(e) =>
                      setCfg((prev) => ({ ...prev, fallbackExchangeRate: e.target.value }))
                    }
                  />
                  <FormField
                    id="inv-prefix"
                    label="Invoice Prefix"
                    value={cfg.prefix}
                    onChange={(e) => setCfg((prev) => ({ ...prev, prefix: e.target.value }))}
                    required
                  />
                  <FormField
                    id="inv-min-step"
                    label="Min Step"
                    type="number"
                    min={1}
                    value={cfg.minStep}
                    onChange={(e) => setCfg((prev) => ({ ...prev, minStep: e.target.value }))}
                  />
                  <FormField
                    id="inv-max-step"
                    label="Max Step"
                    type="number"
                    min={1}
                    value={cfg.maxStep}
                    onChange={(e) => setCfg((prev) => ({ ...prev, maxStep: e.target.value }))}
                  />
                  <div className="flex items-end justify-end sm:col-span-2">
                    <Button type="submit" variant="outline" disabled={saving}>
                      {saving ? <Spinner data-icon="inline-start" /> : null}
                      <span>{saving ? "Regenerating..." : "Save & Regenerate Slips"}</span>
                    </Button>
                  </div>
                </FieldGroup>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Stored Monthly Slips</CardTitle>
              <CardDescription>Click a slip to preview or edit its FX rate</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {invoices.map((slip, idx) => (
                <div
                  key={slip.id}
                  className={cn(
                    "flex items-center justify-between rounded-lg border p-3 transition-colors",
                    idx === safeIndex
                      ? "border-primary bg-muted/60"
                      : "hover:border-muted-foreground/40",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedInvoiceIndex(idx)}
                    className="cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold">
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
                  <Button variant="outline" size="sm" onClick={() => downloadSlips([slip])}>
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
              <CardHeader>
                <CardTitle>Live Invoice Preview &mdash; {activeSlip.monthLabel}</CardTitle>
                <CardDescription>
                  Due {activeSlip.dueDate} &middot; {activeSlip.rateText}
                </CardDescription>
                <CardAction className="flex flex-wrap items-center gap-2">
                  {editingFx ? (
                    <form onSubmit={handleSaveInlineFx} className="flex items-center gap-1.5">
                      <Input
                        aria-label="USD to INR FX rate"
                        type="number"
                        step="0.00001"
                        className="w-28 text-xs"
                        value={fxDraft}
                        onChange={(e) => setFxDraft(e.target.value)}
                      />
                      <Button type="submit" size="sm" disabled={saving}>
                        Save
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setEditingFx(false)}>
                        Cancel
                      </Button>
                    </form>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setFxDraft(String(activeSlip.exchangeRate));
                        setEditingFx(true);
                      }}
                    >
                      Edit FX
                    </Button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => downloadSlips([activeSlip])}
                    disabled={downloading}
                  >
                    <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
                    <span>Download PDF</span>
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border bg-white p-8 text-xs text-zinc-900 shadow-xs">
                  <div className="mb-8 text-sm font-bold tracking-[0.35em] text-zinc-500 uppercase">
                    I N V O I C E
                  </div>

                  <div className="mb-8 grid grid-cols-3 gap-4">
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
                      <div>{cfg.buyerCompany}</div>
                      <div>{cfg.buyerAddress}</div>
                      <div>Tax ID:{cfg.buyerTaxId}</div>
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

                  <div className="mb-6 grid grid-cols-3 gap-4">
                    <div>
                      <div className="font-bold">Contract</div>
                      <div>Traditional</div>
                    </div>
                    <div>
                      <div className="font-bold">Scope</div>
                      <div>{selectedCandidate.role}</div>
                    </div>
                  </div>

                  <div className="mb-6">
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

                  <div className="mb-8">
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
                  <div className="mb-8">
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
