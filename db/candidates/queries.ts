import { asc, eq } from "drizzle-orm";
import { getStudioDb, type StudioDbClient } from "../index";
import { candidates, type CandidateRow } from "./schema";
import { deriveCandidateFullName } from "@/lib/candidates/format";
import type { CandidateDTO } from "@/lib/types/candidate";

export interface CandidateWithUsageDTO extends CandidateDTO {
  usage: {
    taxhoa: number;
    attentive: number;
    invoices: number;
    banks: number;
  };
}

export function toCandidateDto(row: CandidateRow): CandidateDTO {
  return {
    ...row,
    fullName: deriveCandidateFullName(row),
  };
}

export function getAllCandidates(db: StudioDbClient = getStudioDb()): CandidateDTO[] {
  return db.select().from(candidates).orderBy(asc(candidates.id)).all().map(toCandidateDto);
}

export function getCandidateById(
  id: number,
  db: StudioDbClient = getStudioDb(),
): CandidateDTO | null {
  const [row] = db.select().from(candidates).where(eq(candidates.id, id)).limit(1).all();
  return row ? toCandidateDto(row) : null;
}

export function getCandidatesWithUsage(
  db: StudioDbClient = getStudioDb(),
): CandidateWithUsageDTO[] {
  const rows = db.query.candidates
    .findMany({
      with: {
        taxhoaSettings: { columns: { id: true } },
        attentiveSettings: { columns: { id: true } },
        invoiceSettings: { columns: { id: true } },
        banks: { columns: { id: true } },
      },
      orderBy: { id: "asc" },
    })
    .sync();

  return rows.map(({ taxhoaSettings, attentiveSettings, invoiceSettings, banks, ...candidate }) => ({
    ...toCandidateDto(candidate),
    usage: {
      taxhoa: taxhoaSettings.length,
      attentive: attentiveSettings.length,
      invoices: invoiceSettings.length,
      banks: banks.length,
    },
  }));
}
