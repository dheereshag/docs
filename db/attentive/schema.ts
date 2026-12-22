import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { candidates } from "../candidates/schema";

export const attentiveSettings = sqliteTable(
  "attentive_settings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    candidateId: integer("candidate_id")
      .notNull()
      .references(() => candidates.id, { onDelete: "restrict" }),
    offerDate: text("offer_date").notNull(),
    referenceNo: text("reference_no").notNull(),
    designation: text("designation").notNull(),
    department: text("department").notNull(),
    location: text("location").notNull(),
    joiningDate: text("joining_date").notNull(),
    grade: text("grade").notNull(),
    annualFixedCtc: integer("annual_fixed_ctc").notNull().default(1900000),
    performanceBonus: integer("performance_bonus").notNull().default(100000),
    flexiMealInr: integer("flexi_meal_inr").notNull().default(0),
    flexiFuelInr: integer("flexi_fuel_inr").notNull().default(0),
    flexiGiftInr: integer("flexi_gift_inr").notNull().default(0),
    probationMonths: integer("probation_months").notNull().default(2),
  },
  (t) => [index("attentive_settings_candidate_idx").on(t.candidateId)],
);

export type AttentiveSettingsRow = typeof attentiveSettings.$inferSelect;
