import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { candidates } from "../candidates/schema";

export const invoiceSettings = sqliteTable(
  "invoice_settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    slipCount: integer("slip_count").notNull().default(6),
    lastMonthYear: integer("last_month_year").notNull(),
    lastMonthMonth: integer("last_month_month").notNull(),
    lastMonthDay: integer("last_month_day").notNull(),
  },
  (t) => [index("invoice_settings_candidate_idx").on(t.candidateId)],
);

export const invoices = sqliteTable(
  "invoices",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    settingsId: integer("settings_id")
      .notNull()
      .references(() => invoiceSettings.id, { onDelete: "cascade" }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    sortOrder: integer("sort_order").notNull(),
    invoiceNo: text("invoice_no").notNull(),
    monthLabel: text("month_label").notNull(),
    buyer: text("buyer").notNull(),
    issueDate: text("issue_date").notNull(),
    dueDate: text("due_date").notNull(),
    paymentDate: text("payment_date").notNull(),
    dueDateIso: text("due_date_iso").notNull(),
    exchangeRate: real("exchange_rate").notNull(),
    amountInr: real("amount_inr").notNull(),
    amountUsd: real("amount_usd").notNull(),
    metadataDateIso: text("metadata_date_iso").notNull(),
  },
  (t) => [
    index("invoices_settings_order_idx").on(t.settingsId, t.sortOrder, t.id),
    index("invoices_candidate_idx").on(t.candidateId),
    index("invoices_due_date_iso_idx").on(t.dueDateIso),
    uniqueIndex("invoices_candidate_due_uidx").on(t.candidateId, t.dueDateIso),
    uniqueIndex("invoices_settings_invoice_no_uidx").on(t.settingsId, t.invoiceNo),
    check("invoices_exchange_rate_positive", sql`${t.exchangeRate} > 0`),
    check("invoices_amount_inr_positive", sql`${t.amountInr} > 0`),
    check("invoices_amount_usd_positive", sql`${t.amountUsd} > 0`),
  ],
);

export type InvoiceSettingsRow = typeof invoiceSettings.$inferSelect;
export type InvoiceRow = typeof invoices.$inferSelect;
