"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ArrowLeft01Icon,
  Delete02Icon,
  Download01Icon,
  FloppyDiskIcon,
  PlusSignIcon,
  RotateLeft01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  deleteBankAction,
  deleteBankTransactionAction,
  upsertBankAction,
  upsertBankTransactionAction,
} from "@/app/actions/bank";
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
import { FieldGroup } from "@/components/ui/field";
import { RhfNumberField, RhfTextField, RhfTextareaField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { computeBankLedger, formatInrCurrency, formatStatementTimestamp } from "@/lib/bank/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import type { BankDTO } from "@/lib/types/bank";
import type { CandidateDTO } from "@/lib/types/candidate";
import { bankSchema, bankTransactionSchema } from "@/lib/validators/bank";
import type * as z from "zod";

type BankFormValues = z.input<typeof bankSchema>;
type BankTxnFormValues = z.input<typeof bankTransactionSchema>;

function toBankDefaults(bank: BankDTO): BankFormValues {
  return {
    id: bank.id,
    candidateId: bank.candidateId,
    slug: bank.slug,
    displayName: bank.displayName,
    footerLabel: bank.footerLabel,
    accountType: bank.accountType,
    accountNumber: bank.accountNumber,
    branch: bank.branch,
    ifsc: bank.ifsc,
    currency: bank.currency,
    openingBalance: bank.openingBalance,
    page1ItemCount: bank.page1ItemCount,
    expectedTxnCount: bank.transactions.length,
    password: bank.password,
    logoPath: bank.logoPath,
    watermarkPath: bank.watermarkPath,
    pdfCreator: bank.pdfCreator,
    pdfProducer: bank.pdfProducer,
  };
}

function toNewTxnDefaults(bankId: number, nextSortOrder: number): BankTxnFormValues {
  return {
    bankId,
    sortOrder: nextSortOrder,
    txnDate: "",
    details: "",
    debit: 0,
    credit: 0,
  };
}

export function BankWorkspace({
  bank,
  candidates: initialCandidates,
}: {
  bank: BankDTO;
  candidates: CandidateDTO[];
}): React.JSX.Element {
  const router = useRouter();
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

  const [confirmDeleteBank, setConfirmDeleteBank] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activeAction, setActiveAction] = useState<"bank" | "delete" | "txn" | null>(null);
  const { errorMsg, statusMsg, setErrorMsg, setStatusMsg, clearMessages, run } = useAsyncAction();

  const bankForm = useForm<BankFormValues>({
    resolver: zodResolver(bankSchema),
    defaultValues: toBankDefaults(bank),
    mode: "onTouched",
  });

  const txnForm = useForm<BankTxnFormValues>({
    resolver: zodResolver(bankTransactionSchema),
    defaultValues: toNewTxnDefaults(bank.id, bank.transactions.length + 1),
    mode: "onTouched",
  });

  const watchedBank = useWatch({ control: bankForm.control });
  const currentCandidateId = watchedBank.candidateId ?? bank.candidateId;
  const currentDisplayName = watchedBank.displayName || bank.displayName;
  const currentCurrency = watchedBank.currency || bank.currency;

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === currentCandidateId) ?? bank.candidate,
    [candidatesList, currentCandidateId, bank.candidate],
  );

  const previewOpeningBalance =
    typeof watchedBank.openingBalance === "number" && Number.isFinite(watchedBank.openingBalance)
      ? watchedBank.openingBalance
      : bank.openingBalance;

  const ledger = useMemo(
    () => computeBankLedger(previewOpeningBalance, bank.transactions),
    [previewOpeningBalance, bank.transactions],
  );

  function handleCandidateUpserted(saved: CandidateDTO): void {
    setLocalCandidateEdits((prev) => new Map(prev).set(saved.id, saved));
    setStatusMsg(`Updated candidate "${saved.fullName}".`);
  }

  async function onSaveBank(values: BankFormValues): Promise<void> {
    clearMessages();
    setActiveAction("bank");
    const payload: BankFormValues = {
      ...values,
      expectedTxnCount: bank.transactions.length,
    };
    const res = await run(() => upsertBankAction(payload), {
      fallbackError: "Failed to save bank settings.",
      successMessage: "Bank settings saved to data/studio.db.",
    });
    setActiveAction(null);
    if (res?.ok) {
      bankForm.reset(payload);
    }
  }

  async function handleDeleteBank(): Promise<void> {
    if (!confirmDeleteBank) {
      setConfirmDeleteBank(true);
      return;
    }
    setActiveAction("delete");
    const res = await run(() => deleteBankAction(bank.id), {
      fallbackError: "Failed to delete bank.",
    });
    setActiveAction(null);
    if (res?.ok) {
      router.push("/banks");
    } else {
      setConfirmDeleteBank(false);
    }
  }

  async function onAddTransaction(values: BankTxnFormValues): Promise<void> {
    clearMessages();
    setActiveAction("txn");
    const payload: BankTxnFormValues = {
      ...values,
      bankId: bank.id,
      sortOrder: bank.transactions.length + 1,
    };
    const res = await run(() => upsertBankTransactionAction(payload, bank.slug), {
      fallbackError: "Failed to add transaction.",
      successMessage: "Transaction added to data/studio.db.",
    });
    setActiveAction(null);
    if (res?.ok) {
      txnForm.reset(toNewTxnDefaults(bank.id, bank.transactions.length + 2));
    }
  }

  async function handleDeleteTransaction(transactionId: number): Promise<void> {
    await run(() => deleteBankTransactionAction(transactionId, bank.slug), {
      fallbackError: "Failed to delete transaction.",
    });
  }

  async function handleDownloadPdf(): Promise<void> {
    setDownloading(true);
    setErrorMsg(null);
    try {
      const [{ loadBrowserAssets }, { buildBankStatementPdf }] = await Promise.all([
        import("@/lib/pdf/browser-assets"),
        import("@/lib/pdf/bank-statement"),
      ]);
      const assets = await loadBrowserAssets([bank.logoPath, bank.watermarkPath]);
      const values = bankForm.getValues();
      const doc = buildBankStatementPdf({
        bank: {
          ...bank,
          ...values,
          candidate: selectedCandidate,
          openingBalance: previewOpeningBalance,
          page1ItemCount:
            Number.isInteger(values.page1ItemCount) && values.page1ItemCount >= 1
              ? values.page1ItemCount
              : bank.page1ItemCount,
        },
        assets,
      });
      const { filename } = formatStatementTimestamp();
      doc.save(filename);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="xs" render={<Link href="/banks" />} nativeButton={false}>
              <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-start" />
              <span>Banks</span>
            </Button>
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {currentDisplayName}
            </h1>
            <Badge variant="secondary" className="font-mono">
              {bank.slug}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Holder:{" "}
            <strong className="font-medium text-foreground">{selectedCandidate.fullName}</strong>{" "}
            &middot; Ending Balance:{" "}
            <span className="font-mono font-medium text-foreground">
              {formatInrCurrency(ledger.endingBalance, currentCurrency)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={confirmDeleteBank ? "destructive" : "outline"}
            onClick={handleDeleteBank}
            disabled={activeAction === "delete"}
            onBlur={() => setConfirmDeleteBank(false)}
          >
            {activeAction === "delete" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={Delete02Icon} data-icon="inline-start" />
            )}
            <span>
              {activeAction === "delete"
                ? "Deleting..."
                : confirmDeleteBank
                  ? "Confirm Delete"
                  : "Delete Bank"}
            </span>
          </Button>
          <Button type="button" onClick={handleDownloadPdf} disabled={downloading}>
            {downloading ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={Download01Icon} data-icon="inline-start" />
            )}
            <span>{downloading ? "Building jsPDF..." : "Download PDF"}</span>
          </Button>
        </div>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-5">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Account Holder (Candidate FK) &amp; Bank Settings</CardTitle>
              <CardDescription>
                Persisted in <code className="font-mono">data/studio.db</code>. Fields marked{" "}
                <span className="text-destructive">*</span> are required.
              </CardDescription>
              <CardAction>
                <FormDirtyBadge isDirty={bankForm.formState.isDirty} />
              </CardAction>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={bankForm.handleSubmit(onSaveBank)}
                noValidate
                className="flex flex-col gap-4"
              >
                <Controller
                  control={bankForm.control}
                  name="candidateId"
                  render={({ field, fieldState }) => (
                    <CandidateSelector
                      candidates={candidatesList}
                      selectedCandidateId={field.value}
                      onSelectCandidate={field.onChange}
                      onCandidateUpserted={handleCandidateUpserted}
                      label="Account Holder (Candidate FK)"
                      required
                      error={fieldState.error?.message}
                    />
                  )}
                />

                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <RhfTextField
                    control={bankForm.control}
                    name="displayName"
                    id="b-name"
                    label="Display Name"
                    required
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="footerLabel"
                    id="b-footer"
                    label="Footer Label"
                    required
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="accountType"
                    id="b-type"
                    label="Account Type"
                    required
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="accountNumber"
                    id="b-num"
                    label="Account Number"
                    required
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="ifsc"
                    id="b-ifsc"
                    label="IFSC"
                    required
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="branch"
                    id="b-branch"
                    label="Branch"
                    required
                  />
                  <RhfNumberField
                    control={bankForm.control}
                    name="openingBalance"
                    id="b-open"
                    label="Opening Balance"
                    step="0.01"
                    required
                  />
                  <RhfNumberField
                    control={bankForm.control}
                    name="page1ItemCount"
                    id="b-page1"
                    label="Page 1 Rows"
                    min={1}
                    max={30}
                    required
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="password"
                    id="b-pwd"
                    label="PDF Password"
                    placeholder="Optional password"
                    containerClassName="sm:col-span-2"
                  />
                </FieldGroup>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => bankForm.reset()}
                    disabled={!bankForm.formState.isDirty || activeAction === "bank"}
                  >
                    <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
                    <span>Reset</span>
                  </Button>
                  <Button
                    type="submit"
                    disabled={!bankForm.formState.isDirty || activeAction === "bank"}
                  >
                    {activeAction === "bank" ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={FloppyDiskIcon} data-icon="inline-start" />
                    )}
                    <span>{activeAction === "bank" ? "Saving..." : "Save Bank Settings"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>Add Transaction</CardTitle>
              <CardDescription>Appends to SQLite ledger and recalculates balances</CardDescription>
              <CardAction>
                <FormDirtyBadge
                  isDirty={txnForm.formState.isDirty}
                  dirtyLabel="Unsaved edits"
                  cleanLabel="Draft"
                />
              </CardAction>
            </CardHeader>
            <CardContent>
              <form onSubmit={txnForm.handleSubmit(onAddTransaction)} noValidate>
                <FieldGroup className="gap-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <RhfTextField
                      control={txnForm.control}
                      name="txnDate"
                      id="t-date"
                      label="Date"
                      placeholder="01 Nov 2026"
                      required
                    />
                    <RhfNumberField
                      control={txnForm.control}
                      name="debit"
                      id="t-debit"
                      label="Debit"
                      min={0}
                      step="0.01"
                      required
                    />
                    <RhfNumberField
                      control={txnForm.control}
                      name="credit"
                      id="t-credit"
                      label="Credit"
                      min={0}
                      step="0.01"
                      required
                    />
                  </div>
                  <RhfTextareaField
                    control={txnForm.control}
                    name="details"
                    id="t-details"
                    label="Transaction Details"
                    placeholder="UPI/..."
                    required
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => txnForm.reset()}
                      disabled={!txnForm.formState.isDirty || activeAction === "txn"}
                    >
                      <HugeiconsIcon icon={RotateLeft01Icon} data-icon="inline-start" />
                      <span>Reset</span>
                    </Button>
                    <Button type="submit" variant="outline" disabled={activeAction === "txn"}>
                      {activeAction === "txn" ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
                      )}
                      <span>{activeAction === "txn" ? "Adding..." : "Add Transaction"}</span>
                    </Button>
                  </div>
                </FieldGroup>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader className="border-b">
            <CardTitle>Live Statement Ledger Preview</CardTitle>
            <CardDescription className="break-words">
              Holder: {selectedCandidate.fullName} &middot; Opening{" "}
              {formatInrCurrency(previewOpeningBalance, currentCurrency)} &middot; Credits +
              {formatInrCurrency(ledger.totalCredits, currentCurrency)} &middot; Debits -
              {formatInrCurrency(ledger.totalDebits, currentCurrency)}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-2 sm:p-4">
            <Table className="text-xs">
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ledger.transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                      No transactions recorded for this bank yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  ledger.transactions.map((txn) => (
                    <TableRow key={txn.id} className="align-top">
                      <TableCell className="font-mono">{txn.txnDate}</TableCell>
                      <TableCell className="min-w-44 whitespace-pre-line text-muted-foreground">
                        {txn.details}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {txn.debit > 0 ? formatInrCurrency(txn.debit, currentCurrency) : "-"}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium text-primary">
                        {txn.credit > 0 ? formatInrCurrency(txn.credit, currentCurrency) : "-"}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {formatInrCurrency(txn.balance, currentCurrency)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Delete transaction"
                          onClick={() => handleDeleteTransaction(txn.id)}
                        >
                          <HugeiconsIcon icon={Delete02Icon} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
