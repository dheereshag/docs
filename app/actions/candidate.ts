"use server";

import { eq } from "drizzle-orm";
import { getStudioDb } from "@/db";
import { toCandidateDto } from "@/db/candidates/queries";
import { candidates } from "@/db/candidates/schema";
import {
  extractSqliteErrorInfo,
  isSqliteForeignKeyError,
  isSqliteUniqueError,
  parseSchemaInput,
  revalidateAllModules,
} from "@/lib/actions/helpers";
import type { CandidateDTO } from "@/lib/types/candidate";
import { candidateSchema } from "@/lib/validators/candidate";

export type CandidateActionResult =
  | { ok: true; candidate?: CandidateDTO }
  | { ok: false; error: string };

export async function upsertCandidateAction(input: unknown): Promise<CandidateActionResult> {
  const parsed = parseSchemaInput(candidateSchema, input, "Invalid candidate details.");
  if (!parsed.ok) {
    return parsed;
  }

  const db = getStudioDb();
  const { id, ...fields } = parsed.data;

  try {
    let candidate: CandidateDTO | undefined;
    if (id) {
      const [row] = db
        .update(candidates)
        .set(fields)
        .where(eq(candidates.id, id))
        .returning()
        .all();
      if (!row) {
        return { ok: false, error: "Candidate not found." };
      }
      candidate = toCandidateDto(row);
    } else {
      const [row] = db.insert(candidates).values(fields).returning().all();
      candidate = row ? toCandidateDto(row) : undefined;
    }

    revalidateAllModules();
    return { ok: true, candidate };
  } catch (err) {
    if (isSqliteUniqueError(err)) {
      return {
        ok: false,
        error: "A candidate with this Tax ID / PAN already exists.",
      };
    }
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to save candidate.",
    };
  }
}

export async function deleteCandidateAction(candidateId: number): Promise<CandidateActionResult> {
  if (!Number.isInteger(candidateId) || candidateId <= 0) {
    return { ok: false, error: "Invalid candidate id." };
  }

  const db = getStudioDb();
  try {
    db.delete(candidates).where(eq(candidates.id, candidateId)).run();
    revalidateAllModules();
    return { ok: true };
  } catch (err) {
    if (isSqliteForeignKeyError(err)) {
      return {
        ok: false,
        error:
          "Cannot delete candidate while referenced by TaxHoa, Attentive, Invoices, or Bank profiles. Reassign those records first.",
      };
    }
    return {
      ok: false,
      error: extractSqliteErrorInfo(err).message || "Failed to delete candidate.",
    };
  }
}
