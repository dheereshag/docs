import { getStudioDb, type StudioDbOrTx } from "../index";
import { ensureSecondaryIdfcCandidate } from "../candidates/seed";
import { attentiveSettings } from "./schema";

export function seedAttentiveDatabase(
  db: StudioDbOrTx = getStudioDb(),
  options: { reset?: boolean; candidateId?: number } = {},
): { seeded: boolean } {
  const { reset = false } = options;

  const existing = db.select().from(attentiveSettings).limit(1).all();
  if (existing.length > 0 && !reset) {
    return { seeded: false };
  }

  if (reset) {
    db.delete(attentiveSettings).run();
  }

  const candidateId = options.candidateId ?? ensureSecondaryIdfcCandidate(db).id;

  db.insert(attentiveSettings)
    .values({
      candidateId,
      offerDate: "December 15, 2023",
      referenceNo: "372",
      designation: "Software Engineer-I (Backend)",
      department: "Technology Department",
      location: "New Delhi",
      joiningDate: "December 18, 2023",
      grade: "L-3A Grade",
      annualFixedCtc: 1900000,
      performanceBonus: 100000,
      flexiMealInr: 0,
      flexiFuelInr: 0,
      flexiGiftInr: 0,
      probationMonths: 2,
    })
    .run();

  return { seeded: true };
}
