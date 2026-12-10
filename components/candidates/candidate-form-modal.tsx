"use client";

import { useEffect, useState } from "react";
import { upsertCandidateAction } from "@/app/actions/candidate";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { FormField } from "@/components/ui/form-field";
import { Spinner } from "@/components/ui/spinner";
import { StatusBanner } from "@/components/ui/status-banner";
import { useAsyncAction } from "@/lib/hooks/use-async-action";
import { formatSalaryInr } from "@/lib/taxhoa/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import { candidateSchema } from "@/lib/validators/candidate";

interface CandidateFormState {
  fullName: string;
  firstName: string;
  role: string;
  addressLine1: string;
  city: string;
  state: string;
  pinCode: string;
  taxId: string;
  monthlyCompensationInr: string;
}

function toInitialState(candidate?: CandidateDTO | null): CandidateFormState {
  return {
    fullName: candidate?.fullName ?? "",
    firstName: candidate?.firstName ?? "",
    role: candidate?.role ?? "",
    addressLine1: candidate?.addressLine1 ?? "",
    city: candidate?.city ?? "",
    state: candidate?.state ?? "",
    pinCode: candidate?.pinCode ?? "",
    taxId: candidate?.taxId ?? "",
    monthlyCompensationInr: candidate ? String(candidate.monthlyCompensationInr) : "92000",
  };
}

export function CandidateFormModal({
  open,
  candidate,
  onClose,
  onSaved,
}: {
  open: boolean;
  candidate?: CandidateDTO | null;
  onClose: () => void;
  onSaved: (candidate: CandidateDTO) => void;
}): React.JSX.Element {
  const [form, setForm] = useState<CandidateFormState>(() => toInitialState(candidate));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const { pending, errorMsg, setErrorMsg, clearMessages, run } = useAsyncAction();

  useEffect(() => {
    if (open) {
      setForm(toInitialState(candidate));
      setFieldErrors({});
      clearMessages();
    }
  }, [open, candidate, clearMessages]);

  function updateField<K extends keyof CandidateFormState>(
    key: K,
    value: CandidateFormState[K],
  ): void {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  const parsedComp = Number(form.monthlyCompensationInr);
  const previewComp =
    Number.isFinite(parsedComp) && parsedComp > 0 ? formatSalaryInr(parsedComp) : "—";

  async function handleSubmit(e: React.FormEvent): Promise<void> {
    e.preventDefault();
    clearMessages();

    const payload = {
      ...(candidate?.id ? { id: candidate.id } : {}),
      fullName: form.fullName,
      firstName: form.firstName,
      role: form.role,
      addressLine1: form.addressLine1,
      city: form.city,
      state: form.state,
      pinCode: form.pinCode,
      taxId: form.taxId,
      monthlyCompensationInr:
        form.monthlyCompensationInr.trim() === ""
          ? Number.NaN
          : Number(form.monthlyCompensationInr),
    };

    const parsed = candidateSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setErrorMsg(parsed.error.issues[0]?.message ?? "Please review highlighted candidate fields.");
      return;
    }

    const res = await run(() => upsertCandidateAction(payload), {
      fallbackError: "Failed to save candidate.",
    });
    if (res?.ok && res.candidate) {
      onSaved(res.candidate);
      onClose();
    }
  }

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {candidate ? `Edit Candidate: ${candidate.fullName}` : "New Candidate Profile"}
          </DialogTitle>
          <DialogDescription>
            Stored once in <code className="font-mono">candidates</code> and shared across TaxHoa,
            Invoices, and Banks.
          </DialogDescription>
        </DialogHeader>

        <StatusBanner errorMsg={errorMsg} />

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <FieldGroup className="grid gap-3 sm:grid-cols-2">
            <FormField
              id="cand-fullname"
              label="Full Name"
              value={form.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              error={fieldErrors.fullName}
              containerClassName="sm:col-span-2"
            />
            <FormField
              id="cand-firstname"
              label="First Name"
              value={form.firstName}
              onChange={(e) => updateField("firstName", e.target.value)}
              error={fieldErrors.firstName}
            />
            <FormField
              id="cand-role"
              label="Role / Scope"
              value={form.role}
              onChange={(e) => updateField("role", e.target.value)}
              error={fieldErrors.role}
            />
            <FormField
              id="cand-addr"
              label="Address Line 1"
              value={form.addressLine1}
              onChange={(e) => updateField("addressLine1", e.target.value)}
              error={fieldErrors.addressLine1}
              containerClassName="sm:col-span-2"
            />
            <FormField
              id="cand-city"
              label="City"
              value={form.city}
              onChange={(e) => updateField("city", e.target.value)}
              error={fieldErrors.city}
            />
            <FormField
              id="cand-state"
              label="State"
              value={form.state}
              onChange={(e) => updateField("state", e.target.value)}
              error={fieldErrors.state}
            />
            <FormField
              id="cand-pin"
              label="PIN Code"
              value={form.pinCode}
              onChange={(e) => updateField("pinCode", e.target.value)}
              error={fieldErrors.pinCode}
            />
            <FormField
              id="cand-taxid"
              label="Tax ID / PAN"
              value={form.taxId}
              onChange={(e) => updateField("taxId", e.target.value)}
              error={fieldErrors.taxId}
            />
            <FormField
              id="cand-comp"
              label="Monthly Compensation (INR)"
              type="number"
              min={1}
              step="1"
              value={form.monthlyCompensationInr}
              onChange={(e) => updateField("monthlyCompensationInr", e.target.value)}
              error={fieldErrors.monthlyCompensationInr}
              helperText={
                <>
                  Formatted as <span className="font-semibold text-foreground">{previewComp}</span>
                </>
              }
              containerClassName="sm:col-span-2"
            />
          </FieldGroup>

          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Spinner data-icon="inline-start" /> : null}
              {pending ? "Saving..." : candidate ? "Save Candidate" : "Create Candidate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
