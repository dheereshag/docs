"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Cancel01Icon, LockIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { upsertBankAction } from "@/app/actions/bank";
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
import { RhfTextField } from "@/components/ui/rhf-fields";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { computeBankLedger, formatInrCurrency } from "@/lib/bank/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import type { BankDTO } from "@/lib/types/bank";
import type { CandidateDTO } from "@/lib/types/candidate";
import { bankCreateSchema } from "@/lib/validators/bank";
import type * as z from "zod";

type BankCreateFormValues = z.input<typeof bankCreateSchema>;

export function BanksDirectory({
  banks,
  candidates: initialCandidates,
}: {
  banks: BankDTO[];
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

  const [showNew, setShowNew] = useState(false);
  const { pending: saving, errorMsg, statusMsg, clearMessages, run } = useAsyncAction();

  const defaultCandidateId = initialCandidates[0]?.id ?? 1;

  const form = useForm<BankCreateFormValues>({
    resolver: zodResolver(bankCreateSchema),
    defaultValues: {
      candidateId: defaultCandidateId,
      slug: "",
      displayName: "",
      accountNumber: "",
      ifsc: "",
      branch: "Indiranagar Branch",
    },
    mode: "onTouched",
  });

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = form;

  async function onSubmit(values: BankCreateFormValues): Promise<void> {
    clearMessages();
    const normalizedSlug = values.slug.trim().toLowerCase();
    const res = await run(
      () =>
        upsertBankAction({
          candidateId: values.candidateId,
          slug: normalizedSlug,
          displayName: values.displayName,
          footerLabel: values.displayName,
          accountType: "Savings",
          accountNumber: values.accountNumber,
          branch: values.branch,
          ifsc: values.ifsc,
          currency: "INR",
          openingBalance: 0,
          page1ItemCount: 8,
          expectedTxnCount: 0,
          password: "",
          logoPath: `/banks/${normalizedSlug}/logo.jpg`,
          watermarkPath: `/banks/${normalizedSlug}/watermark.jpg`,
          pdfCreator: `${values.displayName.trim()} Statement Engine`,
          pdfProducer: "jsPDF",
        }),
      {
        fallbackError: "Failed to create bank.",
        successMessage: `Created bank "${values.displayName.trim()}".`,
      },
    );
    if (res?.ok) {
      reset({
        candidateId: defaultCandidateId,
        slug: "",
        displayName: "",
        accountNumber: "",
        ifsc: "",
        branch: "Indiranagar Branch",
      });
      setShowNew(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Bank Statement Suites
          </h1>
          <p className="text-sm text-muted-foreground">
            Flat per-bank asset folders under{" "}
            <code className="font-mono">public/banks/&lt;slug&gt;/</code> backed by{" "}
            <code className="font-mono">data/studio.db</code>.
          </p>
        </div>
        <Button type="button" onClick={() => setShowNew((prev) => !prev)} className="w-fit">
          <HugeiconsIcon icon={showNew ? Cancel01Icon : PlusSignIcon} data-icon="inline-start" />
          <span>{showNew ? "Close Form" : "Add Bank Profile"}</span>
        </Button>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      {showNew ? (
        <Card>
          <CardHeader className="border-b">
            <CardTitle>New Bank Profile</CardTitle>
            <CardDescription>
              Create a bank profile linked via <code className="font-mono">candidate_id</code> in{" "}
              <code className="font-mono">data/studio.db</code>. Fields marked{" "}
              <span className="text-destructive">*</span> are required.
            </CardDescription>
            <CardAction>
              <FormDirtyBadge isDirty={isDirty} dirtyLabel="Unsaved edits" cleanLabel="Draft" />
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
              <Controller
                control={control}
                name="candidateId"
                render={({ field, fieldState }) => (
                  <CandidateSelector
                    candidates={candidatesList}
                    selectedCandidateId={field.value}
                    onSelectCandidate={field.onChange}
                    onCandidateUpserted={(saved) =>
                      setLocalCandidateEdits((prev) => new Map(prev).set(saved.id, saved))
                    }
                    label="Account Holder (Candidate FK)"
                    required
                    error={fieldState.error?.message}
                  />
                )}
              />

              <FieldGroup className="grid gap-3 sm:grid-cols-3">
                <RhfTextField
                  control={control}
                  name="slug"
                  id="new-slug"
                  label="Slug (e.g. hdfc)"
                  placeholder="hdfc"
                  required
                />
                <RhfTextField
                  control={control}
                  name="displayName"
                  id="new-name"
                  label="Display Name"
                  placeholder="HDFC Bank"
                  required
                />
                <RhfTextField
                  control={control}
                  name="accountNumber"
                  id="new-acct"
                  label="Account Number"
                  placeholder="501002345678"
                  required
                />
                <RhfTextField
                  control={control}
                  name="ifsc"
                  id="new-ifsc"
                  label="IFSC"
                  placeholder="HDFC0001234"
                  required
                />
                <RhfTextField
                  control={control}
                  name="branch"
                  id="new-branch"
                  label="Branch"
                  required
                />
                <div className="flex flex-wrap items-end justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      reset();
                      setShowNew(false);
                    }}
                    disabled={saving}
                  >
                    <HugeiconsIcon icon={Cancel01Icon} data-icon="inline-start" />
                    <span>Cancel</span>
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
                    )}
                    <span>{saving ? "Creating..." : "Create Bank"}</span>
                  </Button>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {banks.map((bank) => {
          const ledger = computeBankLedger(bank.openingBalance, bank.transactions);
          return (
            <Link key={bank.id} href={`/banks/${bank.slug}`} className="block">
              <Card className="h-full transition-colors hover:ring-foreground/25">
                <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle>{bank.displayName}</CardTitle>
                    <CardDescription className="break-words">
                      {bank.candidate.fullName} &middot;{" "}
                      <code className="font-mono">{bank.slug}</code> &middot; A/C{" "}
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
                    <Badge variant="secondary">{ledger.transactions.length} txns</Badge>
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
                    <div className="font-mono font-semibold">
                      {formatInrCurrency(ledger.endingBalance, bank.currency)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
