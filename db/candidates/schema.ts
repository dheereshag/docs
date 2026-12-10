import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const candidates = sqliteTable("candidates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  fullName: text("full_name").notNull(),
  firstName: text("first_name").notNull(),
  role: text("role").notNull(),
  addressLine1: text("address_line_1").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  pinCode: text("pin_code").notNull(),
  taxId: text("tax_id").notNull(),
  monthlyCompensationInr: real("monthly_compensation_inr").notNull(),
});

export type CandidateRow = typeof candidates.$inferSelect;
export type NewCandidateRow = typeof candidates.$inferInsert;
