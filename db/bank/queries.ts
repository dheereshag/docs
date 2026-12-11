import { getStudioDb, type StudioDbClient } from "../index";
import { toCandidateDto } from "../candidates/queries";
import type { BankDTO } from "@/lib/types/bank";

export function getAllBanks(db: StudioDbClient = getStudioDb()): BankDTO[] {
  const rows = db.query.banks
    .findMany({
      with: {
        candidate: true,
        transactions: { orderBy: { sortOrder: "asc", id: "asc" } },
      },
      orderBy: { id: "asc" },
    })
    .sync();

  return rows.flatMap((row) =>
    row.candidate
      ? [{ ...row, candidate: toCandidateDto(row.candidate), transactions: row.transactions }]
      : [],
  );
}

export function getBankBySlug(slug: string, db: StudioDbClient = getStudioDb()): BankDTO | null {
  const row = db.query.banks
    .findFirst({
      where: { slug },
      with: {
        candidate: true,
        transactions: { orderBy: { sortOrder: "asc", id: "asc" } },
      },
    })
    .sync();

  if (!row?.candidate) {
    return null;
  }

  return {
    ...row,
    candidate: toCandidateDto(row.candidate),
    transactions: row.transactions,
  };
}
