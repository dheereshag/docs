"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  ArrowLeft01Icon,
  Clock01Icon,
  Delete02Icon,
  FloppyDiskIcon,
  PlusSignIcon,
  RefreshIcon,
  RotateLeft01Icon,
  ShuffleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  deleteBankAction,
  deleteBankTransactionAction,
  generateRandomBankTransactionsAction,
  prepareBankStatementExportAction,
  recordBankStatementHistoryAction,
  syncBankSalaryAction,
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
import { PdfExportHeaderButton } from "@/components/ui/pdf-export";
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
    customerId: bank.customerId,
    communicationAddress: bank.communicationAddress,
    emailMasked: bank.emailMasked,
    phoneMasked: bank.phoneMasked,
    ckycMasked: bank.ckycMasked,
    nomination: bank.nomination,
    branch: bank.branch,
    branchAddress: bank.branchAddress,
    ifsc: bank.ifsc,
    micr: bank.micr,
    accountOpeningDate: bank.accountOpeningDate,
    accountStatus: bank.accountStatus,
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
  const [activeAction, setActiveAction] = useState<
    "bank" | "delete" | "txn" | "sync" | "random" | null
  >(null);
  const { errorMsg, statusMsg, setErrorMsg, setStatusMsg, clearMessages, run } = useAsyncAction();

  const bankForm = useForm<BankFormValues>({
    resolver: zodResolver(bankSchema),
    defaultValues: toBankDefaults(bank),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const txnForm = useForm<BankTxnFormValues>({
    resolver: zodResolver(bankTransactionSchema),
    defaultValues: toNewTxnDefaults(bank.id, bank.transactions.length + 1),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const watchedBank = useWatch({ control: bankForm.control });
  const currentCandidateId = watchedBank.candidateId ?? bank.candidateId;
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
      displayName: bank.displayName,
      footerLabel: bank.footerLabel,
      accountType: bank.accountType,
      expectedTxnCount: bank.transactions.length,
    };
    const res = await run(() => upsertBankAction(payload), {
      fallbackError: "Failed to save bank settings.",
      successMessage: "Account details saved.",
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
      successMessage: "Transaction added.",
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

  async function handleSyncSalary(): Promise<void> {
    clearMessages();
    setActiveAction("sync");
    await run(() => syncBankSalaryAction(bank.id, bank.slug), {
      fallbackError: "Failed to sync salary transactions from generated invoices.",
      successMessage: (res) =>
        res.totalInvoices === 0
          ? "No generated invoices found for this contractor yet."
          : `Salary sync complete (${res.insertedCount} added, ${res.linkedCount} linked).`,
    });
    setActiveAction(null);
  }

  async function handleGenerateRandomTxns(): Promise<void> {
    clearMessages();
    setActiveAction("random");
    await run(() => generateRandomBankTransactionsAction(bank.id, bank.slug), {
      fallbackError: "Failed to generate random transactions.",
      successMessage: (res) =>
        `Generated ${res.insertedCount} random UPI transactions (salary credits preserved).`,
    });
    setActiveAction(null);
  }

  async function handleDownloadPdf(): Promise<void> {
    setDownloading(true);
    setErrorMsg(null);
    try {
      const prepared = await prepareBankStatementExportAction(bank.id, bank.slug);
      if (!prepared.ok) {
        setErrorMsg(prepared.error);
        return;
      }

      const [{ loadBrowserAssets }, { buildBankStatementPdf }] = await Promise.all([
        import("@/lib/pdf/browser-assets"),
        import("@/lib/pdf/bank-statement"),
      ]);
      const freshBank = prepared.bank;
      const assets = await loadBrowserAssets([freshBank.logoPath, freshBank.watermarkPath]);
      const values = bankForm.getValues();
      const effectiveBank: BankDTO = {
        ...freshBank,
        ...values,
        displayName: freshBank.displayName,
        footerLabel: freshBank.footerLabel,
        accountType: freshBank.accountType,
        candidate: selectedCandidate,
        openingBalance: previewOpeningBalance,
        page1ItemCount:
          Number.isInteger(values.page1ItemCount) && values.page1ItemCount >= 1
            ? values.page1ItemCount
            : freshBank.page1ItemCount,
      };
      const doc = buildBankStatementPdf({ bank: effectiveBank, assets });
      const { filename, displayDateStr } = formatStatementTimestamp();
      doc.save(filename);

      const exportLedger = computeBankLedger(
        effectiveBank.openingBalance,
        effectiveBank.transactions,
      );
      await recordBankStatementHistoryAction(
        {
          bankId: effectiveBank.id,
          fileName: filename,
          openingBalance: effectiveBank.openingBalance,
          totalCredits: exportLedger.totalCredits,
          totalDebits: exportLedger.totalDebits,
          endingBalance: exportLedger.endingBalance,
          transactionCount: exportLedger.transactions.length,
          generatedAt: displayDateStr,
        },
        effectiveBank.slug,
      );

      setStatusMsg(
        prepared.synced.insertedCount > 0
          ? `Synced ${prepared.synced.insertedCount} salary credit(s), exported PDF, and saved statement history.`
          : `Exported ${effectiveBank.displayName} statement PDF and saved history.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="xs" render={<Link href="/banks" />} nativeButton={false}>
              <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-start" />
              <span>Banks</span>
            </Button>
            <h1 className="text-2xl font-semibold tracking-tight">{bank.displayName}</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Holder:{" "}
            <strong className="font-medium text-foreground">{selectedCandidate.fullName}</strong>{" "}
            &middot; Ending Balance:{" "}
            <span className="font-mono font-medium text-foreground tabular-nums">
              {formatInrCurrency(ledger.endingBalance, currentCurrency)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleSyncSalary}
            disabled={activeAction === "sync" || activeAction === "random" || downloading}
          >
            {activeAction === "sync" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={RefreshIcon} data-icon="inline-start" />
            )}
            <span>{activeAction === "sync" ? "Syncing Salary..." : "Sync Salary"}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleGenerateRandomTxns}
            disabled={activeAction === "random" || activeAction === "sync" || downloading}
          >
            {activeAction === "random" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={ShuffleIcon} data-icon="inline-start" />
            )}
            <span>{activeAction === "random" ? "Generating..." : "Random Txns"}</span>
          </Button>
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
          <PdfExportHeaderButton loading={downloading} onClick={handleDownloadPdf} />
        </div>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-5">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Account Details</CardTitle>
              <CardDescription>
                Fields marked <span className="text-destructive">*</span> are required.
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
                      label="Account Holder"
                      required
                      error={fieldState.error?.message}
                    />
                  )}
                />

                <FieldGroup className="grid gap-3 sm:grid-cols-2">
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
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="customerId"
                    id="b-cid"
                    label="Customer ID"
                    placeholder="5226181370"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="micr"
                    id="b-micr"
                    label="MICR"
                    placeholder="160751009"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="accountOpeningDate"
                    id="b-open-date"
                    label="Account Opening Date"
                    placeholder="2026-07-18"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="accountStatus"
                    id="b-status"
                    label="Account Status"
                    placeholder="ACTIVE"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="nomination"
                    id="b-nom"
                    label="Nomination"
                    placeholder="Not Registered"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="emailMasked"
                    id="b-email"
                    label="Masked Email"
                    placeholder="d********g@gmail.com"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="phoneMasked"
                    id="b-phone"
                    label="Masked Phone"
                    placeholder="********5528"
                  />
                  <RhfTextField
                    control={bankForm.control}
                    name="ckycMasked"
                    id="b-ckyc"
                    label="Masked CKYC"
                    placeholder="***********6482"
                  />
                </FieldGroup>

                <FieldGroup className="grid gap-3">
                  <RhfTextareaField
                    control={bankForm.control}
                    name="branchAddress"
                    id="b-branch-addr"
                    label="Branch Address"
                    placeholder="Branch street, city, pin"
                  />
                  <RhfTextareaField
                    control={bankForm.control}
                    name="communicationAddress"
                    id="b-comm-addr"
                    label="Communication Address Override"
                    placeholder="Leave blank to use candidate profile address"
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
                    <span>{activeAction === "bank" ? "Saving..." : "Save Settings"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle>Add Transaction</CardTitle>
              <CardDescription>
                Append a debit or credit entry to the statement ledger.
              </CardDescription>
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

        <div className="flex flex-col gap-6 lg:col-span-7">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>Transactions Ledger</CardTitle>
              <CardDescription className="break-words tabular-nums">
                Opening {formatInrCurrency(previewOpeningBalance, currentCurrency)} &middot; Credits
                +{formatInrCurrency(ledger.totalCredits, currentCurrency)} &middot; Debits -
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
                        <TableCell className="text-right font-mono tabular-nums">
                          {txn.debit > 0 ? formatInrCurrency(txn.debit, currentCurrency) : "-"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium text-primary tabular-nums">
                          {txn.credit > 0 ? formatInrCurrency(txn.credit, currentCurrency) : "-"}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium tabular-nums">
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

          <Card>
            <CardHeader className="border-b">
              <CardTitle>Statement History</CardTitle>
              <CardDescription>
                Persisted SQLite snapshots of generated bank statement exports.
              </CardDescription>
              <CardAction>
                <Badge variant="secondary" className="tabular-nums">
                  <HugeiconsIcon icon={Clock01Icon} data-icon="inline-start" />
                  <span>{bank.statementHistory.length} saved</span>
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="p-2 sm:p-4">
              <Table className="text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead>Generated At</TableHead>
                    <TableHead>File</TableHead>
                    <TableHead className="text-right">Txns</TableHead>
                    <TableHead className="text-right">Credits</TableHead>
                    <TableHead className="text-right">Ending Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bank.statementHistory.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                        No statement exports recorded yet. Click Export PDF to save one.
                      </TableCell>
                    </TableRow>
                  ) : (
                    bank.statementHistory.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono whitespace-nowrap tabular-nums">
                          {entry.generatedAt}
                        </TableCell>
                        <TableCell className="max-w-48 truncate font-mono text-muted-foreground">
                          {entry.fileName}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {entry.transactionCount}
                        </TableCell>
                        <TableCell className="text-right font-mono text-primary tabular-nums">
                          +{formatInrCurrency(entry.totalCredits, currentCurrency)}
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium tabular-nums">
                          {formatInrCurrency(entry.endingBalance, currentCurrency)}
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
    </div>
  );
}
