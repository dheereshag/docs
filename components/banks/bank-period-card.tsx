"use client";

import { Calendar03Icon } from "@hugeicons/core-free-icons";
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
import { DateRangePickerField } from "@/components/ui/date-picker";
import { formatInrCurrency } from "@/lib/bank/format";
import type { StatementPeriodPreset } from "@/lib/types/bank";

const PERIOD_PRESETS: Array<{ value: StatementPeriodPreset; label: string }> = [
  { value: "last-1m", label: "Last 1 Month" },
  { value: "last-3m", label: "Last 3 Months" },
  { value: "last-6m", label: "Last 6 Months" },
  { value: "all", label: "All Time" },
  { value: "custom", label: "Custom" },
];

export function BankPeriodCard({
  periodPreset,
  onSelectPreset,
  customRange,
  onCustomRangeChange,
  statementPeriodLabel,
  periodOpeningBalance,
  transactionCount,
  currency,
}: {
  periodPreset: StatementPeriodPreset;
  onSelectPreset: (preset: StatementPeriodPreset) => void;
  customRange: { from: string; to: string };
  onCustomRangeChange: (next: { from: string; to: string }) => void;
  statementPeriodLabel: string;
  periodOpeningBalance: number;
  transactionCount: number;
  currency: string;
}): React.JSX.Element {
  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle>Statement Period</CardTitle>
        <CardDescription>
          Select a preset or custom date window for ledger filtering and PDF export.
        </CardDescription>
        <CardAction>
          <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
            <HugeiconsIcon icon={Calendar03Icon} data-icon="inline-start" />
            <span>{statementPeriodLabel}</span>
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-1.5">
          {PERIOD_PRESETS.map((item) => {
            const isActive = periodPreset === item.value;
            return (
              <Button
                key={item.value}
                type="button"
                size="xs"
                variant={isActive ? "default" : "outline"}
                onClick={() => onSelectPreset(item.value)}
              >
                {item.value === "custom" ? (
                  <HugeiconsIcon icon={Calendar03Icon} data-icon="inline-start" />
                ) : null}
                <span>{item.label}</span>
              </Button>
            );
          })}
        </div>

        {periodPreset === "custom" ? (
          <DateRangePickerField
            id="bank-period-range"
            label="Custom Statement Range"
            fromValue={customRange.from}
            toValue={customRange.to}
            placeholder="Select start & end date"
            onRangeChange={onCustomRangeChange}
          />
        ) : null}

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-xs">
          <div>
            <dt className="text-muted-foreground">Period Opening</dt>
            <dd className="font-mono font-medium tabular-nums">
              {formatInrCurrency(periodOpeningBalance, currency)}
            </dd>
          </div>
          <div className="text-right">
            <dt className="text-muted-foreground">Transactions</dt>
            <dd className="font-mono font-medium tabular-nums">{transactionCount}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
