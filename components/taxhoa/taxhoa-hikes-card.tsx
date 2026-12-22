"use client";

import { useState } from "react";
import {
  AlertCircleIcon,
  Delete02Icon,
  PencilEdit02Icon,
  PlusSignIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { deleteTaxhoaHikeAction } from "@/app/actions/taxhoa";
import { TaxhoaHikeFormModal } from "@/components/taxhoa/taxhoa-hike-form-modal";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { PdfExportRow } from "@/components/ui/pdf-export";
import { Spinner } from "@/components/ui/spinner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatHikePercent, formatSalaryInr } from "@/lib/taxhoa/format";
import type { TaxhoaHikeDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

export function TaxhoaHikesCard({
  taxhoa,
  settingsDirty,
  downloadingTarget,
  onExportHike,
  onNotify,
  onError,
}: {
  taxhoa: TaxhoaSettingsDTO;
  settingsDirty: boolean;
  downloadingTarget: string | null;
  onExportHike: (hike: TaxhoaHikeDTO) => void;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}): React.JSX.Element {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaxhoaHikeDTO | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const { pending, run } = useAsyncAction();

  async function handleDelete(hike: TaxhoaHikeDTO): Promise<void> {
    setDeletingId(hike.id);
    const res = await run(() => deleteTaxhoaHikeAction(hike.id), {
      fallbackError: "Failed to delete hike letter.",
    });
    setDeletingId(null);
    if (res?.ok) {
      onNotify(`Deleted hike letter effective ${hike.effectiveDate}.`);
    } else if (res && !res.ok) {
      onError(res.error);
    }
  }

  return (
    <>
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-lg font-semibold tracking-tight">
            Salary Revisions / Hike Letters
          </CardTitle>
          <CardDescription>
            Manage chronological compensation revisions for {taxhoa.candidate.fullName}.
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
              <span>Add Hike Letter</span>
            </Button>
          </CardAction>
        </CardHeader>

        {settingsDirty ? (
          <div className="border-b px-5 py-3">
            <Alert>
              <HugeiconsIcon icon={AlertCircleIcon} />
              <AlertDescription>
                Save Letter Details first if you changed offer salary, joining date, or relieving
                date.
              </AlertDescription>
            </Alert>
          </div>
        ) : null}

        <CardContent className="divide-y p-0">
          {taxhoa.hikes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
              <span className="inline-flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <HugeiconsIcon icon={Wallet01Icon} className="size-5" />
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">No hike letters yet</p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  Add a salary revision or promotion letter to generate a single-page TaxHoa PDF
                  chained from the Offer Letter.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <HugeiconsIcon icon={PlusSignIcon} data-icon="inline-start" />
                <span>Add Hike Letter</span>
              </Button>
            </div>
          ) : (
            taxhoa.hikes.map((hike) => {
              const targetKey = `hike-${hike.id}`;
              const isDeleting = pending && deletingId === hike.id;
              const pctLabel =
                hike.increaseInr === 0 ? "Title Change" : formatHikePercent(hike.increasePercent);
              const notePreview =
                hike.note && hike.note.length > 90 ? `${hike.note.slice(0, 87)}...` : hike.note;

              return (
                <PdfExportRow
                  key={hike.id}
                  title={
                    <>
                      <span>Effective {hike.effectiveDate}</span>
                      <Badge variant="secondary" className="tabular-nums">
                        {pctLabel}
                      </Badge>
                      {hike.newRole ? <Badge variant="outline">Promotion</Badge> : null}
                      {hike.previousCompensationSource === "override" ? (
                        <Badge variant="outline">Manual prev</Badge>
                      ) : null}
                    </>
                  }
                  subtitle={
                    <span className="tabular-nums">
                      {formatSalaryInr(hike.resolvedPreviousCompensationInr)} →{" "}
                      {formatSalaryInr(hike.revisedCompensationInr)}/mo (
                      {formatSalaryInr(hike.revisedAnnualInr)}/yr)
                      {hike.newRole ? ` • ${hike.previousRole} → ${hike.newRole}` : ""}
                    </span>
                  }
                  meta={
                    <>
                      Letter dated {hike.letterDate}
                      {notePreview ? ` • ${notePreview}` : ""}
                    </>
                  }
                  loading={downloadingTarget === targetKey}
                  disabled={downloadingTarget !== null || isDeleting}
                  onExport={() => onExportHike(hike)}
                  extraActions={
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isDeleting}
                        onClick={() => {
                          setEditing(hike);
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
                        aria-label={`Delete hike letter effective ${hike.effectiveDate}`}
                        title="Delete hike letter"
                        disabled={isDeleting || downloadingTarget !== null}
                        onClick={() => handleDelete(hike)}
                        className="text-destructive hover:bg-destructive/10"
                      >
                        {isDeleting ? <Spinner /> : <HugeiconsIcon icon={Delete02Icon} />}
                      </Button>
                    </>
                  }
                />
              );
            })
          )}
        </CardContent>
      </Card>

      <TaxhoaHikeFormModal
        open={modalOpen}
        taxhoa={taxhoa}
        hike={editing}
        onClose={() => setModalOpen(false)}
        onSaved={(saved, isEdit) =>
          onNotify(
            isEdit
              ? `Updated hike letter effective ${saved.effectiveDate}.`
              : `Created hike letter effective ${saved.effectiveDate}.`,
          )
        }
      />
    </>
  );
}
