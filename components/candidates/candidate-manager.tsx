"use client";

import { useState } from "react";
import {
  BankIcon,
  Delete02Icon,
  File01Icon,
  File02Icon,
  Invoice01Icon,
  PencilEdit02Icon,
  PlusSignIcon,
  User02Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { deleteCandidateAction } from "@/app/actions/candidate";
import type { CandidateWithUsageDTO } from "@/db/candidates/queries";
import { CandidateFormModal } from "@/components/candidates/candidate-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatCandidateCityStatePin } from "@/lib/candidates/format";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";

export function CandidateManager({
  candidates,
}: {
  candidates: CandidateWithUsageDTO[];
}): React.JSX.Element {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CandidateDTO | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const { pending, errorMsg, statusMsg, setStatusMsg, run } = useAsyncAction();

  async function handleDelete(candidate: CandidateWithUsageDTO): Promise<void> {
    setDeletingId(candidate.id);
    await run(() => deleteCandidateAction(candidate.id), {
      fallbackError: "Failed to delete candidate.",
      successMessage: `Deleted candidate "${candidate.fullName}".`,
    });
    setDeletingId(null);
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-0.5">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-foreground">
            <HugeiconsIcon icon={User02Icon} className="size-4 text-primary" />
            <span>Candidates</span>
          </h2>
          <p className="text-sm text-muted-foreground">
            Shared person, address, and compensation details used across all document suites.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
          <span>New Candidate</span>
        </Button>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      <div className="grid gap-4 md:grid-cols-2">
        {candidates.map((candidate) => {
          const totalRefs =
            candidate.usage.taxhoa +
            candidate.usage.attentive +
            candidate.usage.invoices +
            candidate.usage.banks;
          const isDeleting = pending && deletingId === candidate.id;

          return (
            <Card key={candidate.id} className="flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-base font-semibold">{candidate.fullName}</CardTitle>
                    <CardDescription className="text-xs">{candidate.role}</CardDescription>
                  </div>
                  <Badge variant="secondary" className="font-mono tabular-nums">
                    <HugeiconsIcon icon={Wallet01Icon} data-icon="inline-start" />
                    <span>{formatSalaryInr(candidate.monthlyCompensationInr)}</span>
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                  <p>
                    {candidate.addressLine1}, {formatCandidateCityStatePin(candidate)}
                  </p>
                  <p>
                    PAN / Tax ID:{" "}
                    <span className="font-mono text-foreground">{candidate.taxId}</span>
                  </p>
                </div>

                <Separator />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">
                      <HugeiconsIcon icon={File01Icon} data-icon="inline-start" />
                      <span>TaxHoa: {candidate.usage.taxhoa}</span>
                    </Badge>
                    <Badge variant="outline">
                      <HugeiconsIcon icon={File02Icon} data-icon="inline-start" />
                      <span>Attentive: {candidate.usage.attentive}</span>
                    </Badge>
                    <Badge variant="outline">
                      <HugeiconsIcon icon={Invoice01Icon} data-icon="inline-start" />
                      <span>Invoices: {candidate.usage.invoices}</span>
                    </Badge>
                    <Badge variant="outline">
                      <HugeiconsIcon icon={BankIcon} data-icon="inline-start" />
                      <span>Banks: {candidate.usage.banks}</span>
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditing(candidate);
                        setModalOpen(true);
                      }}
                    >
                      <HugeiconsIcon icon={PencilEdit02Icon} data-icon="inline-start" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${candidate.fullName}`}
                      disabled={totalRefs > 0 || isDeleting}
                      title={
                        totalRefs > 0
                          ? "Reassign TaxHoa, Attentive, Invoices, and Bank profiles before deleting"
                          : "Delete candidate"
                      }
                      onClick={() => handleDelete(candidate)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      {isDeleting ? <Spinner /> : <HugeiconsIcon icon={Delete02Icon} />}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <CandidateFormModal
        open={modalOpen}
        candidate={editing}
        onClose={() => setModalOpen(false)}
        onSaved={(saved) => setStatusMsg(`Saved candidate "${saved.fullName}".`)}
      />
    </section>
  );
}
