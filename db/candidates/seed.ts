import { asc, eq } from "drizzle-orm";
import { getStudioDb, type StudioDbOrTx } from "../index";
import { candidates, type CandidateRow } from "./schema";

export const DEFAULT_CANDIDATE_SEED = {
  firstName: "Kaushlendra",
  middleName: "Pratap",
  lastName: "Singh",
  role: "Software Engineer",
  addressLine1: "Bankasiya Shivratana Singh, Bankasiya",
  addressLine2: "",
  city: "Gonda",
  state: "Uttar Pradesh",
  pinCode: "271302",
  taxId: "PKWPS0547H",
  monthlyCompensationInr: 92000,
};

export const SECONDARY_IDFC_CANDIDATE_SEED = {
  firstName: "Dheeresh",
  middleName: "",
  lastName: "Agarwal",
  role: "Software Engineer",
  addressLine1: "C/O Arun Kumar Agarwal, B-42B, Balajipuram",
  addressLine2: "Albatiya Road, Shahganj",
  city: "Agra",
  state: "Uttar Pradesh",
  pinCode: "282010",
  taxId: "DEOPA2908Q",
  monthlyCompensationInr: 280000,
};

export function ensureDefaultCandidate(db: StudioDbOrTx = getStudioDb()): CandidateRow {
  const [existing] = db.select().from(candidates).orderBy(asc(candidates.id)).limit(1).all();
  if (existing) {
    return existing;
  }

  const [created] = db.insert(candidates).values(DEFAULT_CANDIDATE_SEED).returning().all();
  return created;
}

export function ensureSecondaryIdfcCandidate(db: StudioDbOrTx = getStudioDb()): CandidateRow {
  const [existing] = db
    .select()
    .from(candidates)
    .where(eq(candidates.taxId, SECONDARY_IDFC_CANDIDATE_SEED.taxId))
    .limit(1)
    .all();
  if (existing) {
    return existing;
  }

  const [created] = db.insert(candidates).values(SECONDARY_IDFC_CANDIDATE_SEED).returning().all();
  return created;
}
