"use client";

import { useState } from "react";
import {
  Delete02Icon,
  PencilEdit02Icon,
  PlusSignIcon,
  User02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { deleteCandidateAction } from "@/app/actions/candidate";
import type { CandidateWithUsageDTO } from "@/db/candidates/queries";
import { CandidateFormModal } from "@/components/candidates/candidate-form-modal";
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
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-lg">
          <HugeiconsIcon icon={User02Icon} className="size-4 text-primary" />
          <span>Shared Candidates Directory</span>
        </CardTitle>
        <CardDescription>
          Single source of truth in <code className="font-mono">data/studio.db</code> referenced via{" "}
          <code className="font-mono">candidate_id</code> foreign keys across TaxHoa, Invoices, and
          Banks.
        </CardDescription>
        <CardAction>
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
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

        <div className="grid gap-3 md:grid-cols-2">
          {candidates.map((candidate) => {
            const totalRefs =
              candidate.usage.taxhoa + candidate.usage.invoices + candidate.usage.banks;
            const isDeleting = pending && deletingId === candidate.id;

            return (
              <div
                key={candidate.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border bg-muted/40 p-3.5"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-foreground">{candidate.fullName}</span>
                        <Badge variant="outline" className="font-mono">
                          #{candidate.id}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{candidate.role}</p>
                    </div>
                    <Badge variant="secondary" className="font-mono">
                      {formatSalaryInr(candidate.monthlyCompensationInr)}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {candidate.addressLine1}, {formatCandidateCityStatePin(candidate)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Tax ID / PAN:{" "}
                    <code className="font-mono text-foreground">{candidate.taxId}</code>
                  </p>
                </div>

                <Separator />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">TaxHoa: {candidate.usage.taxhoa}</Badge>
                    <Badge variant="outline">Invoices: {candidate.usage.invoices}</Badge>
                    <Badge variant="outline">Banks: {candidate.usage.banks}</Badge>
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
                          ? "Reassign TaxHoa, Invoices, and Bank profiles before deleting"
                          : "Delete candidate"
                      }
                      onClick={() => handleDelete(candidate)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      {isDeleting ? <Spinner /> : <HugeiconsIcon icon={Delete02Icon} />}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>

      <CandidateFormModal
        open={modalOpen}
        candidate={editing}
        onClose={() => setModalOpen(false)}
        onSaved={(saved) => setStatusMsg(`Saved candidate "${saved.fullName}".`)}
      />
    </Card>
  );
}
