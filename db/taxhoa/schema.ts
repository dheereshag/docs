import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { candidates } from "../candidates/schema";

export const taxhoaSettings = sqliteTable(
  "taxhoa_settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    company: text("company").notNull(),
    companyShort: text("company_short").notNull(),
    founderName: text("founder_name").notNull(),
    founderTitle: text("founder_title").notNull(),
    offerDate: text("offer_date").notNull(),
    offerDeadline: text("offer_deadline").notNull(),
    joiningDate: text("joining_date").notNull(),
    relievingDate: text("relieving_date").notNull(),
    issueDate: text("issue_date").notNull(),
    brandTagline: text("brand_tagline").notNull(),
    orgAddress: text("org_address").notNull(),
    supportEmail: text("support_email").notNull(),
    workingHours: text("working_hours").notNull(),
    benefitsJson: text("benefits_json").notNull(),
    employmentTerms: text("employment_terms").notNull(),
    pdfAuthor: text("pdf_author").notNull(),
    pdfCreator: text("pdf_creator").notNull(),
    pdfProducer: text("pdf_producer").notNull(),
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
  (t) => [index("taxhoa_letters_settings_idx").on(t.settingsId)],
);

export type TaxhoaSettingsRow = typeof taxhoaSettings.$inferSelect;
export type TaxhoaLetterRow = typeof taxhoaLetters.$inferSelect;
