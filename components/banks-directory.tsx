"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LockIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { upsertBankAction } from "@/app/actions/bank";
import { CandidateSelector } from "@/components/candidates/candidate-selector";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { computeBankLedger, formatInrCurrency } from "@/lib/bank/format";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import type { BankDTO } from "@/lib/types/bank";
import type { CandidateDTO } from "@/lib/types/candidate";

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
  const [candidateId, setCandidateId] = useState<number>(initialCandidates[0]?.id ?? 1);
  const [slug, setSlug] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifsc, setIfsc] = useState("");
  const [branch, setBranch] = useState("Indiranagar Branch");
  const { pending: saving, errorMsg, statusMsg, run } = useAsyncAction();

  async function handleCreateBank(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    const normalizedSlug = slug.trim().toLowerCase();
    const res = await run(
      () =>
        upsertBankAction({
          candidateId,
          slug: normalizedSlug,
          displayName,
          footerLabel: displayName,
          accountType: "Savings",
          accountNumber,
          branch,
          ifsc,
          currency: "INR",
          openingBalance: 0,
          page1ItemCount: 8,
          expectedTxnCount: 0,
          password: "",
          logoPath: `/banks/${normalizedSlug}/logo.jpg`,
          watermarkPath: `/banks/${normalizedSlug}/watermark.jpg`,
          pdfCreator: `${displayName} Statement Engine`,
          pdfProducer: "jsPDF",
        }),
      {
        fallbackError: "Failed to create bank.",
        successMessage: `Created bank "${displayName}".`,
      },
    );
    if (res?.ok) {
      setSlug("");
      setDisplayName("");
      setAccountNumber("");
      setIfsc("");
      setShowNew(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bank Statement Suites</h1>
          <p className="text-sm text-muted-foreground">
            Flat per-bank asset folders under{" "}
            <code className="font-mono">public/banks/&lt;slug&gt;/</code> backed by{" "}
            <code className="font-mono">data/studio.db</code>.
          </p>
        </div>
        <Button onClick={() => setShowNew((prev) => !prev)}>
          <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
          <span>Add Bank Profile</span>
        </Button>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      {showNew ? (
        <Card>
          <CardHeader>
            <CardTitle>New Bank Profile</CardTitle>
            <CardDescription>
              Create a bank profile linked via <code className="font-mono">candidate_id</code> in{" "}
              <code className="font-mono">data/studio.db</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <CandidateSelector
              candidates={candidatesList}
              selectedCandidateId={candidateId}
              onSelectCandidate={setCandidateId}
              onCandidateUpserted={(saved) =>
                setLocalCandidateEdits((prev) => new Map(prev).set(saved.id, saved))
              }
              label="Account Holder (Candidate FK)"
            />

            <form onSubmit={handleCreateBank}>
              <FieldGroup className="grid gap-3 sm:grid-cols-3">
                <FormField
                  id="new-slug"
                  label="Slug (e.g. hdfc)"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="hdfc"
                  required
                />
                <FormField
                  id="new-name"
                  label="Display Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="HDFC Bank"
                  required
                />
                <FormField
                  id="new-acct"
                  label="Account Number"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="501002345678"
                  required
                />
                <FormField
                  id="new-ifsc"
                  label="IFSC"
                  value={ifsc}
                  onChange={(e) => setIfsc(e.target.value)}
                  placeholder="HDFC0001234"
                  required
                />
                <FormField
                  id="new-branch"
                  label="Branch"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  required
                />
                <div className="flex items-end justify-end">
                  <Button type="submit" disabled={saving}>
                    {saving ? <Spinner data-icon="inline-start" /> : null}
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
                <CardHeader className="flex flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle>{bank.displayName}</CardTitle>
                    <CardDescription>
                      {bank.candidate.fullName} &middot;{" "}
                      <code className="font-mono">{bank.slug}</code> &middot; A/C{" "}
                      <span className="font-mono">{bank.accountNumber}</span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {bank.password ? (
                      <Badge variant="outline">
                        <HugeiconsIcon icon={LockIcon} data-icon="inline-start" />
                        <span>Protected</span>
                      </Badge>
                    ) : null}
                    <Badge variant="secondary">{ledger.transactions.length} txns</Badge>
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground">IFSC / Branch</div>
                    <div className="font-medium">
                      {bank.ifsc} &middot; {bank.branch}
                    </div>
                  </div>
                  <div className="text-right">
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
