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
import { invoices } from "../invoice/schema";

export const banks = sqliteTable(
  "banks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    displayName: text("display_name").notNull(),
    footerLabel: text("footer_label").notNull(),
    accountType: text("account_type").notNull(),
    accountNumber: text("account_number").notNull(),
    customerId: text("customer_id").notNull().default(""),
    communicationAddress: text("communication_address").notNull().default(""),
    emailMasked: text("email_masked").notNull().default(""),
    phoneMasked: text("phone_masked").notNull().default(""),
    ckycMasked: text("ckyc_masked").notNull().default(""),
    nomination: text("nomination").notNull().default("Not Registered"),
    branch: text("branch").notNull(),
    branchAddress: text("branch_address").notNull().default(""),
    ifsc: text("ifsc").notNull(),
    micr: text("micr").notNull().default(""),
    accountOpeningDate: text("account_opening_date").notNull().default(""),
    accountStatus: text("account_status").notNull().default("ACTIVE"),
    currency: text("currency").notNull().default("INR"),
    openingBalance: real("opening_balance").notNull(),
    page1ItemCount: integer("page_1_item_count").notNull().default(5),
    expectedTxnCount: integer("expected_txn_count").notNull().default(16),
    password: text("password").notNull().default(""),
    logoPath: text("logo_path"),
    watermarkPath: text("watermark_path"),
    pdfCreator: text("pdf_creator").notNull(),
    pdfProducer: text("pdf_producer").notNull(),
  },
  (t) => [index("banks_candidate_idx").on(t.candidateId)],
);

export const bankTransactions = sqliteTable(
  "bank_transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bankId: integer("bank_id")
      .notNull()
      .references(() => banks.id, { onDelete: "cascade" }),
    invoiceId: integer("invoice_id").references(() => invoices.id, { onDelete: "set null" }),
    sortOrder: integer("sort_order").notNull(),
    txnDate: text("txn_date").notNull(),
    details: text("details").notNull(),
    debit: real("debit").notNull().default(0),
    credit: real("credit").notNull().default(0),
  },
  (t) => [
    index("bank_transactions_bank_order_idx").on(t.bankId, t.sortOrder, t.id),
    uniqueIndex("bank_transactions_bank_invoice_uidx").on(t.bankId, t.invoiceId),
    check("bank_transactions_amounts_non_negative", sql`${t.debit} >= 0 AND ${t.credit} >= 0`),
  ],
);

export const bankStatementHistory = sqliteTable(
  "bank_statement_history",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bankId: integer("bank_id")
      .notNull()
      .references(() => banks.id, { onDelete: "cascade" }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    fileName: text("file_name").notNull(),
    openingBalance: real("opening_balance").notNull(),
    totalCredits: real("total_credits").notNull(),
    totalDebits: real("total_debits").notNull(),
    endingBalance: real("ending_balance").notNull(),
    transactionCount: integer("transaction_count").notNull(),
    generatedAt: text("generated_at").notNull(),
  },
  (t) => [
    index("bank_statement_history_bank_idx").on(t.bankId, t.generatedAt, t.id),
    index("bank_statement_history_candidate_idx").on(t.candidateId),
  ],
);

export type BankRow = typeof banks.$inferSelect;
export type BankTransactionRow = typeof bankTransactions.$inferSelect;
export type BankStatementHistoryRow = typeof bankStatementHistory.$inferSelect;
