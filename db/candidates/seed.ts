import { asc } from "drizzle-orm";
import { getStudioDb, type StudioDbOrTx } from "../index";
import { candidates, type CandidateRow } from "./schema";

export const DEFAULT_CANDIDATE_SEED = {
  firstName: "Kaushlendra",
  middleName: "Pratap",
  lastName: "Singh",
  role: "Software Engineer",
  addressLine1: "Bankasiya Shivratana Singh, Bankasiya",
  city: "Gonda",
  state: "Uttar Pradesh",
  pinCode: "271302",
  taxId: "PKWPS0547H",
  monthlyCompensationInr: 92000,
};

export function ensureDefaultCandidate(db: StudioDbOrTx = getStudioDb()): CandidateRow {
  const [existing] = db.select().from(candidates).orderBy(asc(candidates.id)).limit(1).all();
  if (existing) {
    return existing;
  }

  const [created] = db.insert(candidates).values(DEFAULT_CANDIDATE_SEED).returning().all();
  return created;
}
