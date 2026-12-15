"use client";

import Link from "next/link";
import { LeftToRightListDashIcon, LockIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { computeBankLedger, formatInrCurrency } from "@/lib/bank/format";
import type { BankDTO } from "@/lib/types/bank";

export function BankDirectoryGrid({ banks }: { banks: BankDTO[] }): React.JSX.Element {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {banks.map((bank) => {
        const ledger = computeBankLedger(bank.openingBalance, bank.transactions);
        return (
          <Link key={bank.id} href={`/banks/${bank.slug}`} className="group block">
            <Card className="h-full transition-colors group-hover:border-primary/40 group-hover:bg-accent/30">
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <CardTitle>{bank.displayName}</CardTitle>
                  <CardDescription className="break-words">
                    {bank.candidate.fullName} &middot; A/C{" "}
                    <span className="font-mono">{bank.accountNumber}</span>
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {bank.password ? (
                    <Badge variant="outline">
                      <HugeiconsIcon icon={LockIcon} data-icon="inline-start" />
                      <span>Protected</span>
                    </Badge>
                  ) : null}
                  <Badge variant="secondary">
                    <HugeiconsIcon icon={LeftToRightListDashIcon} data-icon="inline-start" />
                    <span>{ledger.transactions.length} txns</span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div>
                  <div className="text-xs text-muted-foreground">IFSC / Branch</div>
                  <div className="font-medium">
                    {bank.ifsc} &middot; {bank.branch}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-muted-foreground">Ending Balance</div>
                  <div className="font-mono font-semibold tabular-nums">
                    {formatInrCurrency(ledger.endingBalance, bank.currency)}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
