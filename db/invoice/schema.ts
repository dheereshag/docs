import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { candidates } from "../candidates/schema";

export const invoiceSettings = sqliteTable(
  "invoice_settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    buyerCompany: text("buyer_company").notNull(),
    buyerAddress: text("buyer_address").notNull(),
    buyerTaxId: text("buyer_tax_id").notNull(),
    slipCount: integer("slip_count").notNull().default(6),
    lastMonthYear: integer("last_month_year").notNull(),
    lastMonthMonth: integer("last_month_month").notNull(),
    lastMonthDay: integer("last_month_day").notNull(),
    prefix: text("prefix").notNull().default("ONTOP"),
    baseInvoiceNumber: integer("base_invoice_number").notNull(),
    minStep: integer("min_step").notNull().default(35000),
    maxStep: integer("max_step").notNull().default(48000),
    fallbackExchangeRate: real("fallback_exchange_rate").notNull().default(82.15),
    companyName: text("company_name").notNull(),
    companyAddress: text("company_address").notNull(),
    pdfTitle: text("pdf_title").notNull(),
    pdfAuthor: text("pdf_author").notNull(),
    pdfCreator: text("pdf_creator").notNull(),
    pdfProducer: text("pdf_producer").notNull(),
    pdfSubject: text("pdf_subject").notNull(),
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
    sortOrder: integer("sort_order").notNull(),
    invoiceNo: text("invoice_no").notNull(),
    monthLabel: text("month_label").notNull(),
    buyer: text("buyer").notNull(),
    issueDate: text("issue_date").notNull(),
    dueDate: text("due_date").notNull(),
    paymentDate: text("payment_date").notNull(),
    dueDateIso: text("due_date_iso").notNull(),
    exchangeRate: real("exchange_rate").notNull(),
    metadataDateIso: text("metadata_date_iso").notNull(),
  },
  (t) => [index("invoices_settings_idx").on(t.settingsId)],
);

export type InvoiceSettingsRow = typeof invoiceSettings.$inferSelect;
export type InvoiceRow = typeof invoices.$inferSelect;
