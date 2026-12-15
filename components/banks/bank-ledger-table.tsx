"use client";

import { Clock01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatInrCurrency } from "@/lib/bank/format";
import type { BankLedgerSummary, BankStatementHistoryDTO } from "@/lib/types/bank";

export function BankLedgerTables({
  currency,
  periodOpeningBalance,
  ledger,
  statementHistory,
  onDeleteTransaction,
}: {
  currency: string;
  periodOpeningBalance: number;
  ledger: BankLedgerSummary;
  statementHistory: BankStatementHistoryDTO[];
  onDeleteTransaction: (id: number) => void;
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6 lg:col-span-8">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Transactions Ledger</CardTitle>
          <CardDescription className="break-words tabular-nums">
            Opening {formatInrCurrency(periodOpeningBalance, currency)} &middot; Credits +
            {formatInrCurrency(ledger.totalCredits, currency)} &middot; Debits -
            {formatInrCurrency(ledger.totalDebits, currency)}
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
                    No transactions fall inside this statement period.
                  </TableCell>
                </TableRow>
              ) : (
                ledger.transactions.map((txn) => (
                  <TableRow key={txn.id} className="align-top">
                    <TableCell className="font-mono whitespace-nowrap">{txn.txnDate}</TableCell>
                    <TableCell className="min-w-44 whitespace-pre-line text-muted-foreground">
                      {txn.details}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {txn.debit > 0 ? formatInrCurrency(txn.debit, currency) : "-"}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium text-primary tabular-nums">
                      {txn.credit > 0 ? formatInrCurrency(txn.credit, currency) : "-"}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium tabular-nums">
                      {formatInrCurrency(txn.balance, currency)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Delete transaction"
                        onClick={() => onDeleteTransaction(txn.id)}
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
              <span>{statementHistory.length} saved</span>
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
              {statementHistory.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No statement exports recorded yet. Click Export PDF to save one.
                  </TableCell>
                </TableRow>
              ) : (
                statementHistory.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono whitespace-nowrap tabular-nums">
                      {entry.generatedAt}
                    </TableCell>
                    <TableCell className="max-w-52 truncate font-mono text-muted-foreground">
                      {entry.fileName}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {entry.transactionCount}
                    </TableCell>
                    <TableCell className="text-right font-mono text-primary tabular-nums">
                      +{formatInrCurrency(entry.totalCredits, currency)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium tabular-nums">
                      {formatInrCurrency(entry.endingBalance, currency)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
