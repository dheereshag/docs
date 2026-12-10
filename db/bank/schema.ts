import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { candidates } from "../candidates/schema";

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
    branch: text("branch").notNull(),
    ifsc: text("ifsc").notNull(),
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
    sortOrder: integer("sort_order").notNull(),
    txnDate: text("txn_date").notNull(),
    details: text("details").notNull(),
    debit: real("debit").notNull().default(0),
    credit: real("credit").notNull().default(0),
  },
  (t) => [index("bank_transactions_bank_idx").on(t.bankId)],
);

export type BankRow = typeof banks.$inferSelect;
export type BankTransactionRow = typeof bankTransactions.$inferSelect;
