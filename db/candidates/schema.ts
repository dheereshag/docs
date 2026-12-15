import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const candidates = sqliteTable(
  "candidates",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    firstName: text("first_name").notNull(),
    middleName: text("middle_name").notNull().default(""),
    lastName: text("last_name").notNull().default(""),
    role: text("role").notNull(),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2").notNull().default(""),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pinCode: text("pin_code").notNull(),
    taxId: text("tax_id").notNull(),
    monthlyCompensationInr: real("monthly_compensation_inr").notNull(),
  },
  (t) => [
    uniqueIndex("candidates_tax_id_uidx").on(t.taxId),
    index("candidates_name_idx").on(t.lastName, t.firstName),
  ],
);

export type CandidateRow = typeof candidates.$inferSelect;
export type NewCandidateRow = typeof candidates.$inferInsert;
