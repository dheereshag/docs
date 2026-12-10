import { asc, eq } from "drizzle-orm";
import { getStudioDb, type StudioDbClient } from "../index";
import { candidates } from "./schema";
import type { CandidateDTO } from "@/lib/types/candidate";

export interface CandidateWithUsageDTO extends CandidateDTO {
  usage: {
    taxhoa: number;
    invoices: number;
    banks: number;
  };
}

export function getAllCandidates(db: StudioDbClient = getStudioDb()): CandidateDTO[] {
  return db.select().from(candidates).orderBy(asc(candidates.id)).all();
}

export function getCandidateById(
  id: number,
  db: StudioDbClient = getStudioDb(),
): CandidateDTO | null {
  const [row] = db.select().from(candidates).where(eq(candidates.id, id)).limit(1).all();
  return row ?? null;
}

export function getCandidatesWithUsage(
  db: StudioDbClient = getStudioDb(),
): CandidateWithUsageDTO[] {
  const rows = db.query.candidates
    .findMany({
      with: {
        taxhoaSettings: { columns: { id: true } },
        invoiceSettings: { columns: { id: true } },
        banks: { columns: { id: true } },
      },
      orderBy: { id: "asc" },
    })
    .sync();

  return rows.map(({ taxhoaSettings, invoiceSettings, banks, ...candidate }) => ({
    ...candidate,
    usage: {
      taxhoa: taxhoaSettings.length,
      invoices: invoiceSettings.length,
      banks: banks.length,
    },
  }));
}
