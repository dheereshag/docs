import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { candidates } from "../candidates/schema";

export const taxhoaSettings = sqliteTable(
  "taxhoa_settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    offerReleaseDate: text("offer_release_date").notNull().default("June 05, 2025"),
    offerCompensationInr: integer("offer_compensation_inr").notNull().default(92000),
    isUnpaidIntern: integer("is_unpaid_intern", { mode: "boolean" }).notNull().default(false),
    joiningDate: text("joining_date").notNull(),
    relievingDate: text("relieving_date"),
    issueDate: text("issue_date"),
  },
  (t) => [index("taxhoa_settings_candidate_idx").on(t.candidateId)],
);

export const taxhoaLetters = sqliteTable(
  "taxhoa_letters",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    settingsId: integer("settings_id")
      .notNull()
      .references(() => taxhoaSettings.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    pdfFilePrefix: text("pdf_file_prefix").notNull(),
    titlePrefix: text("title_prefix").notNull(),
    subject: text("subject").notNull(),
    metadataDateIso: text("metadata_date_iso").notNull(),
  },
  (t) => [index("taxhoa_letters_settings_id_idx").on(t.settingsId, t.id)],
);

export const taxhoaHikes = sqliteTable(
  "taxhoa_hikes",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    settingsId: integer("settings_id")
      .notNull()
      .references(() => taxhoaSettings.id, { onDelete: "cascade" }),
    letterDate: text("letter_date").notNull(),
    effectiveDate: text("effective_date").notNull(),
    effectiveDateIso: text("effective_date_iso").notNull(),
    previousCompensationInr: integer("previous_compensation_inr"),
    revisedCompensationInr: integer("revised_compensation_inr").notNull(),
    newRole: text("new_role"),
    note: text("note"),
    metadataDateIso: text("metadata_date_iso").notNull(),
  },
  (t) => [
    uniqueIndex("taxhoa_hikes_settings_effective_uidx").on(t.settingsId, t.effectiveDateIso),
    index("taxhoa_hikes_settings_id_idx").on(t.settingsId, t.id),
  ],
);

export type TaxhoaSettingsRow = typeof taxhoaSettings.$inferSelect;
export type TaxhoaLetterRow = typeof taxhoaLetters.$inferSelect;
export type TaxhoaHikeRow = typeof taxhoaHikes.$inferSelect;
export type NewTaxhoaHikeRow = typeof taxhoaHikes.$inferInsert;
