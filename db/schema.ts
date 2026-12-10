import { defineRelations } from "drizzle-orm";
import { bankTransactions, banks } from "./bank/schema";
import { candidates } from "./candidates/schema";
import { invoiceSettings, invoices } from "./invoice/schema";
import { taxhoaLetters, taxhoaSettings } from "./taxhoa/schema";

export * from "./candidates/schema";
export * from "./taxhoa/schema";
export * from "./invoice/schema";
export * from "./bank/schema";

export const studioRelations = defineRelations(
  {
    candidates,
    taxhoaSettings,
    taxhoaLetters,
    invoiceSettings,
    invoices,
    banks,
    bankTransactions,
  },
  (r) => ({
    candidates: {
      taxhoaSettings: r.many.taxhoaSettings({
        from: r.candidates.id,
        to: r.taxhoaSettings.candidateId,
      }),
      invoiceSettings: r.many.invoiceSettings({
        from: r.candidates.id,
        to: r.invoiceSettings.candidateId,
      }),
      banks: r.many.banks({
        from: r.candidates.id,
        to: r.banks.candidateId,
      }),
    },
    taxhoaSettings: {
      candidate: r.one.candidates({
        from: r.taxhoaSettings.candidateId,
        to: r.candidates.id,
      }),
      letters: r.many.taxhoaLetters({
        from: r.taxhoaSettings.id,
        to: r.taxhoaLetters.settingsId,
      }),
    },
    taxhoaLetters: {
      settings: r.one.taxhoaSettings({
        from: r.taxhoaLetters.settingsId,
        to: r.taxhoaSettings.id,
      }),
    },
    invoiceSettings: {
      candidate: r.one.candidates({
        from: r.invoiceSettings.candidateId,
        to: r.candidates.id,
      }),
      slips: r.many.invoices({
        from: r.invoiceSettings.id,
        to: r.invoices.settingsId,
      }),
    },
    invoices: {
      settings: r.one.invoiceSettings({
        from: r.invoices.settingsId,
        to: r.invoiceSettings.id,
      }),
    },
    banks: {
      candidate: r.one.candidates({
        from: r.banks.candidateId,
        to: r.candidates.id,
      }),
      transactions: r.many.bankTransactions({
        from: r.banks.id,
        to: r.bankTransactions.bankId,
      }),
    },
    bankTransactions: {
      bank: r.one.banks({
        from: r.bankTransactions.bankId,
        to: r.banks.id,
      }),
    },
  }),
);
