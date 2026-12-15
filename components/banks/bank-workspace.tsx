"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, subMonths } from "date-fns";
import { useForm } from "react-hook-form";
import { deleteBankAction } from "@/app/actions/bank";
import {
  deleteBankTransactionAction,
  generateRandomBankTransactionsAction,
  syncBankSalaryAction,
  upsertBankTransactionAction,
} from "@/app/actions/bank-transactions";
import { BankAccountSummaryCard } from "@/components/banks/bank-account-summary-card";
import { exportBankStatementPdf } from "@/components/banks/bank-export";
import { BankHeader } from "@/components/banks/bank-header";
import { BankLedgerTables } from "@/components/banks/bank-ledger-table";
import { BankPeriodCard } from "@/components/banks/bank-period-card";
import {
  BankTransactionFormCard,
  type BankTxnFormValues,
} from "@/components/banks/bank-transaction-form-card";
import { StatusBanner } from "@/components/ui/status-banner";
import { filterBankLedgerForPeriod, resolveStatementPeriodRange } from "@/lib/bank/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatTaxhoaDate, parseTaxhoaDate } from "@/lib/taxhoa/format";
import type { BankDTO, StatementPeriodPreset, StatementPeriodRange } from "@/lib/types/bank";
import { bankTransactionSchema } from "@/lib/validators/bank";

function toNewTxnDefaults(bankId: number, nextSortOrder: number): BankTxnFormValues {
  return { bankId, sortOrder: nextSortOrder, txnDate: "", details: "", debit: 0, credit: 0 };
}

export function BankWorkspace({ bank }: { bank: BankDTO }): React.JSX.Element {
  const router = useRouter();
  const [periodPreset, setPeriodPreset] = useState<StatementPeriodPreset>("last-1m");
  const [customRange, setCustomRange] = useState<{ from: string; to: string }>(() => {
    const today = new Date();
    return {
      from: formatTaxhoaDate(subMonths(today, 1)),
      to: formatTaxhoaDate(today),
    };
  });
  const [confirmDeleteBank, setConfirmDeleteBank] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [activeAction, setActiveAction] = useState<"delete" | "txn" | "sync" | "random" | null>(
    null,
  );
  const { errorMsg, statusMsg, setErrorMsg, setStatusMsg, clearMessages, run } = useAsyncAction();

  const txnForm = useForm<BankTxnFormValues>({
    resolver: zodResolver(bankTransactionSchema),
    defaultValues: toNewTxnDefaults(bank.id, bank.transactions.length + 1),
    mode: "onSubmit",
    reValidateMode: "onSubmit",
  });

  const activePeriodRange = useMemo<StatementPeriodRange>(() => {
    const parsedFrom = parseTaxhoaDate(customRange.from);
    const parsedTo = parseTaxhoaDate(customRange.to);
    return resolveStatementPeriodRange(periodPreset, {
      fromIso: parsedFrom ? format(parsedFrom, "yyyy-MM-dd") : undefined,
      toIso: parsedTo ? format(parsedTo, "yyyy-MM-dd") : undefined,
    });
  }, [periodPreset, customRange]);

  const {
    openingBalance: periodOpeningBalance,
    ledger,
    statementPeriodLabel,
  } = useMemo(
    () => filterBankLedgerForPeriod(bank.openingBalance, bank.transactions, activePeriodRange),
    [bank.openingBalance, bank.transactions, activePeriodRange],
  );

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
    const payload = { ...values, bankId: bank.id, sortOrder: bank.transactions.length + 1 };
    const res = await run(() => upsertBankTransactionAction(payload, bank.slug), {
      fallbackError: "Failed to add transaction.",
      successMessage: "Transaction added.",
    });
    setActiveAction(null);
    if (res?.ok) txnForm.reset(toNewTxnDefaults(bank.id, bank.transactions.length + 2));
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
    await run(() => generateRandomBankTransactionsAction(bank.id, bank.slug, activePeriodRange), {
      fallbackError: "Failed to generate random transactions.",
      successMessage: (res) =>
        res.insertedCount > 0
          ? `Added ${res.insertedCount} random UPI transactions for uncovered months.`
          : "All months in this period already have transactions.",
    });
    setActiveAction(null);
  }

  async function handleDownloadPdf(): Promise<void> {
    setDownloading(true);
    setErrorMsg(null);
    try {
      const res = await exportBankStatementPdf({ bank, periodRange: activePeriodRange });
      if (res.ok) setStatusMsg(res.message);
      else setErrorMsg(res.error);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <BankHeader
        displayName={bank.displayName}
        holderName={bank.candidate.fullName}
        endingBalance={ledger.endingBalance}
        currency={bank.currency}
        activeAction={activeAction}
        confirmDeleteBank={confirmDeleteBank}
        downloading={downloading}
        onSyncSalary={handleSyncSalary}
        onGenerateRandomTxns={handleGenerateRandomTxns}
        onDeleteBank={handleDeleteBank}
        onBlurDelete={() => setConfirmDeleteBank(false)}
        onDownloadPdf={handleDownloadPdf}
      />
      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-4">
          <BankPeriodCard
            periodPreset={periodPreset}
            onSelectPreset={setPeriodPreset}
            customRange={customRange}
            onCustomRangeChange={setCustomRange}
            statementPeriodLabel={statementPeriodLabel}
            periodOpeningBalance={periodOpeningBalance}
            transactionCount={ledger.transactions.length}
            currency={bank.currency}
          />
          <BankAccountSummaryCard bank={bank} />
          <BankTransactionFormCard
            form={txnForm}
            saving={activeAction === "txn"}
            onSubmit={onAddTransaction}
          />
        </div>
        <BankLedgerTables
          currency={bank.currency}
          periodOpeningBalance={periodOpeningBalance}
          ledger={ledger}
          statementHistory={bank.statementHistory}
          onDeleteTransaction={handleDeleteTransaction}
        />
      </div>
    </div>
  );
}
