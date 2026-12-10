"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Delete02Icon, Download01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { FormField, TextareaField } from "@/components/ui/form-field";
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

  const [formState, setFormState] = useState({
    candidateId: bank.candidateId,
    displayName: bank.displayName,
    footerLabel: bank.footerLabel,
    accountType: bank.accountType,
    accountNumber: bank.accountNumber,
    branch: bank.branch,
    ifsc: bank.ifsc,
    currency: bank.currency,
    openingBalance: String(bank.openingBalance),
    page1ItemCount: String(bank.page1ItemCount),
    password: bank.password,
  });

  const [newTxn, setNewTxn] = useState({
    txnDate: "",
    details: "",
    debit: "0",
    credit: "0",
  });
  const [confirmDeleteBank, setConfirmDeleteBank] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activeAction, setActiveAction] = useState<"bank" | "delete" | "txn" | null>(null);
  const { errorMsg, statusMsg, setErrorMsg, setStatusMsg, run } = useAsyncAction();

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === formState.candidateId) ?? bank.candidate,
    [candidatesList, formState.candidateId, bank.candidate],
  );

  const previewOpeningBalance = Number.isFinite(Number(formState.openingBalance))
    ? Number(formState.openingBalance)
    : bank.openingBalance;
  const ledger = useMemo(
    () => computeBankLedger(previewOpeningBalance, bank.transactions),
    [previewOpeningBalance, bank.transactions],
  );

  function handleCandidateUpserted(saved: CandidateDTO): void {
    setLocalCandidateEdits((prev) => new Map(prev).set(saved.id, saved));
    setStatusMsg(`Updated candidate "${saved.fullName}".`);
  }

  async function handleSaveBank(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setActiveAction("bank");
    await run(
      () =>
        upsertBankAction({
          id: bank.id,
          candidateId: formState.candidateId,
          slug: bank.slug,
          displayName: formState.displayName,
          footerLabel: formState.footerLabel,
          accountType: formState.accountType,
          accountNumber: formState.accountNumber,
          branch: formState.branch,
          ifsc: formState.ifsc,
          currency: formState.currency,
          openingBalance:
            formState.openingBalance.trim() === "" ? Number.NaN : Number(formState.openingBalance),
          page1ItemCount:
            formState.page1ItemCount.trim() === "" ? Number.NaN : Number(formState.page1ItemCount),
          expectedTxnCount: bank.transactions.length,
          password: formState.password,
          logoPath: bank.logoPath,
          watermarkPath: bank.watermarkPath,
          pdfCreator: bank.pdfCreator,
          pdfProducer: bank.pdfProducer,
        }),
      {
        fallbackError: "Failed to save bank settings.",
        successMessage: "Bank settings saved to data/studio.db.",
      },
    );
    setActiveAction(null);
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

  async function handleAddTransaction(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    setActiveAction("txn");
    const res = await run(
      () =>
        upsertBankTransactionAction(
          {
            bankId: bank.id,
            sortOrder: bank.transactions.length + 1,
            txnDate: newTxn.txnDate,
            details: newTxn.details,
            debit: newTxn.debit.trim() === "" ? 0 : Number(newTxn.debit),
            credit: newTxn.credit.trim() === "" ? 0 : Number(newTxn.credit),
          },
          bank.slug,
        ),
      {
        fallbackError: "Failed to add transaction.",
        successMessage: "Transaction added to data/studio.db.",
      },
    );
    setActiveAction(null);
    if (res?.ok) {
      setNewTxn({ txnDate: "", details: "", debit: "0", credit: "0" });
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
      const parsedPage1 = Number(formState.page1ItemCount);
      const doc = buildBankStatementPdf({
        bank: {
          ...bank,
          ...formState,
          candidate: selectedCandidate,
          openingBalance: previewOpeningBalance,
          page1ItemCount:
            Number.isInteger(parsedPage1) && parsedPage1 >= 1 ? parsedPage1 : bank.page1ItemCount,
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link href="/banks" className="text-sm text-muted-foreground hover:text-foreground">
              Banks /
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight">{formState.displayName}</h1>
            <Badge variant="secondary" className="font-mono">
              {bank.slug}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Holder:{" "}
            <strong className="font-medium text-foreground">{selectedCandidate.fullName}</strong>{" "}
            &middot; Ending Balance:{" "}
            <span className="font-mono font-medium text-foreground">
              {formatInrCurrency(ledger.endingBalance, formState.currency)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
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
          <Button onClick={handleDownloadPdf} disabled={downloading}>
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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Account Holder (Candidate FK) &amp; Bank Settings</CardTitle>
              <CardDescription>
                Persisted in <code className="font-mono">data/studio.db</code>
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <CandidateSelector
                candidates={candidatesList}
                selectedCandidateId={formState.candidateId}
                onSelectCandidate={(candidateId) =>
                  setFormState((prev) => ({ ...prev, candidateId }))
                }
                onCandidateUpserted={handleCandidateUpserted}
                label="Account Holder (Candidate FK)"
              />

              <form onSubmit={handleSaveBank}>
                <FieldGroup className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    id="b-name"
                    label="Display Name"
                    value={formState.displayName}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, displayName: e.target.value }))
                    }
                  />
                  <FormField
                    id="b-footer"
                    label="Footer Label"
                    value={formState.footerLabel}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, footerLabel: e.target.value }))
                    }
                  />
                  <FormField
                    id="b-type"
                    label="Account Type"
                    value={formState.accountType}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, accountType: e.target.value }))
                    }
                  />
                  <FormField
                    id="b-num"
                    label="Account Number"
                    value={formState.accountNumber}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, accountNumber: e.target.value }))
                    }
                  />
                  <FormField
                    id="b-ifsc"
                    label="IFSC"
                    value={formState.ifsc}
                    onChange={(e) => setFormState((prev) => ({ ...prev, ifsc: e.target.value }))}
                  />
                  <FormField
                    id="b-branch"
                    label="Branch"
                    value={formState.branch}
                    onChange={(e) => setFormState((prev) => ({ ...prev, branch: e.target.value }))}
                  />
                  <FormField
                    id="b-open"
                    label="Opening Balance"
                    type="number"
                    step="0.01"
                    value={formState.openingBalance}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, openingBalance: e.target.value }))
                    }
                  />
                  <FormField
                    id="b-page1"
                    label="Page 1 Rows"
                    type="number"
                    value={formState.page1ItemCount}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, page1ItemCount: e.target.value }))
                    }
                  />
                  <FormField
                    id="b-pwd"
                    label="PDF Password"
                    value={formState.password}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, password: e.target.value }))
                    }
                    placeholder="Optional password"
                    containerClassName="sm:col-span-2"
                  />
                  <div className="flex justify-end sm:col-span-2">
                    <Button type="submit" disabled={activeAction === "bank"}>
                      {activeAction === "bank" ? <Spinner data-icon="inline-start" /> : null}
                      <span>{activeAction === "bank" ? "Saving..." : "Save Bank Settings"}</span>
                    </Button>
                  </div>
                </FieldGroup>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Add Transaction</CardTitle>
              <CardDescription>Appends to SQLite ledger and recalculates balances</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddTransaction}>
                <FieldGroup className="gap-3">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <FormField
                      id="t-date"
                      label="Date"
                      placeholder="01 Nov 2026"
                      value={newTxn.txnDate}
                      onChange={(e) => setNewTxn((prev) => ({ ...prev, txnDate: e.target.value }))}
                    />
                    <FormField
                      id="t-debit"
                      label="Debit"
                      type="number"
                      step="0.01"
                      value={newTxn.debit}
                      onChange={(e) => setNewTxn((prev) => ({ ...prev, debit: e.target.value }))}
                    />
                    <FormField
                      id="t-credit"
                      label="Credit"
                      type="number"
                      step="0.01"
                      value={newTxn.credit}
                      onChange={(e) => setNewTxn((prev) => ({ ...prev, credit: e.target.value }))}
                    />
                  </div>
                  <TextareaField
                    id="t-details"
                    label="Transaction Details"
                    placeholder="UPI/..."
                    value={newTxn.details}
                    onChange={(e) => setNewTxn((prev) => ({ ...prev, details: e.target.value }))}
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    className="w-full"
                    disabled={activeAction === "txn"}
                  >
                    {activeAction === "txn" ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
                    )}
                    <span>{activeAction === "txn" ? "Adding..." : "Add Transaction"}</span>
                  </Button>
                </FieldGroup>
              </form>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Live Statement Ledger Preview</CardTitle>
            <CardDescription>
              Holder: {selectedCandidate.fullName} &middot; Opening{" "}
              {formatInrCurrency(previewOpeningBalance, formState.currency)} &middot; Credits +
              {formatInrCurrency(ledger.totalCredits, formState.currency)} &middot; Debits -
              {formatInrCurrency(ledger.totalDebits, formState.currency)}
            </CardDescription>
          </CardHeader>
          <CardContent>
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
                      <TableCell className="whitespace-pre-line text-muted-foreground">
                        {txn.details}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {txn.debit > 0 ? formatInrCurrency(txn.debit, formState.currency) : "-"}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium text-primary">
                        {txn.credit > 0 ? formatInrCurrency(txn.credit, formState.currency) : "-"}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {formatInrCurrency(txn.balance, formState.currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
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
