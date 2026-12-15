"use client";

import { useMemo, useState } from "react";
import { Cancel01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { upsertBankAction } from "@/app/actions/bank";
import { BankDirectoryGrid } from "@/components/banks/bank-directory-grid";
import { CreateBankCard, type BankCreateFormValues } from "@/components/banks/create-bank-card";
import { Button } from "@/components/ui/button";
import { StatusBanner } from "@/components/ui/status-banner";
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
    for (const [id, cand] of localCandidateEdits) merged.set(id, cand);
    return [...merged.values()];
  }, [initialCandidates, localCandidateEdits]);

  const [showNew, setShowNew] = useState(false);
  const { pending: saving, errorMsg, statusMsg, clearMessages, run } = useAsyncAction();
  const defaultCandidateId = initialCandidates[0]?.id ?? 1;

  async function onSubmitCreate(
    values: BankCreateFormValues,
    resetForm: () => void,
  ): Promise<void> {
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
          customerId: "",
          communicationAddress: "",
          emailMasked: "",
          phoneMasked: "",
          ckycMasked: "",
          nomination: "Not Registered",
          branch: values.branch,
          branchAddress: "",
          ifsc: values.ifsc,
          micr: "",
          accountOpeningDate: "",
          accountStatus: "ACTIVE",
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
      resetForm();
      setShowNew(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Bank Statements</h1>
          <p className="text-sm text-muted-foreground">
            Manage bank accounts, synced salary transactions, and statement export history.
          </p>
        </div>
        <Button type="button" onClick={() => setShowNew((prev) => !prev)} className="w-fit">
          <HugeiconsIcon icon={showNew ? Cancel01Icon : PlusSignIcon} data-icon="inline-start" />
          <span>{showNew ? "Close Form" : "Add Bank Profile"}</span>
        </Button>
      </div>

      <StatusBanner errorMsg={errorMsg} statusMsg={statusMsg} />

      {showNew ? (
        <CreateBankCard
          candidates={candidatesList}
          defaultCandidateId={defaultCandidateId}
          saving={saving}
          onCandidateUpserted={(saved) =>
            setLocalCandidateEdits((prev) => new Map(prev).set(saved.id, saved))
          }
          onSubmitValues={onSubmitCreate}
          onClose={() => setShowNew(false)}
        />
      ) : null}

      <BankDirectoryGrid banks={banks} />
    </div>
  );
}
