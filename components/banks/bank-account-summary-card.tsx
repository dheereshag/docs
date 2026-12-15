"use client";

import Link from "next/link";
import { User02Icon } from "@hugeicons/core-free-icons";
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
import type { BankDTO } from "@/lib/types/bank";

export function BankAccountSummaryCard({ bank }: { bank: BankDTO }): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Account Summary</CardTitle>
        <CardDescription>
          Read-only bank profile linked to {bank.candidate.fullName}.
        </CardDescription>
        <CardAction>
          <Badge variant="outline">{bank.accountStatus || "ACTIVE"}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
          <div>
            <dt className="text-muted-foreground">Account Number</dt>
            <dd className="font-mono font-medium">{bank.accountNumber}</dd>
          </div>
          {bank.customerId ? (
            <div>
              <dt className="text-muted-foreground">Customer ID</dt>
              <dd className="font-mono font-medium">{bank.customerId}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-muted-foreground">IFSC</dt>
            <dd className="font-mono font-medium">{bank.ifsc}</dd>
          </div>
          {bank.micr ? (
            <div>
              <dt className="text-muted-foreground">MICR</dt>
              <dd className="font-mono font-medium">{bank.micr}</dd>
            </div>
          ) : null}
          <div className="col-span-2">
            <dt className="text-muted-foreground">Branch</dt>
            <dd className="font-medium">{bank.branch}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Account Type</dt>
            <dd className="font-medium">{bank.accountType}</dd>
          </div>
          {bank.accountOpeningDate ? (
            <div>
              <dt className="text-muted-foreground">Opened</dt>
              <dd className="font-mono">{bank.accountOpeningDate}</dd>
            </div>
          ) : null}
        </dl>

        <div className="border-t pt-3">
          <Button
            variant="ghost"
            size="xs"
            className="px-0 text-primary"
            render={<Link href="/" />}
            nativeButton={false}
          >
            <HugeiconsIcon icon={User02Icon} data-icon="inline-start" />
            <span>Manage Holder in Candidate Portal</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
