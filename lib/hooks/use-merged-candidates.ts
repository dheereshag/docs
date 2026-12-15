"use client";

import { useCallback, useMemo, useState } from "react";
import type { CandidateDTO } from "@/lib/types/candidate";

export function useMergedCandidates(
  initialCandidates: CandidateDTO[],
  selectedCandidateId: number,
  fallbackCandidate: CandidateDTO,
  onStatus?: (message: string) => void,
) {
  const [localCandidateEdits, setLocalCandidateEdits] = useState<Map<number, CandidateDTO>>(
    () => new Map(),
  );

  const candidatesList = useMemo(() => {
    const merged = new Map(initialCandidates.map((c) => [c.id, c]));
    for (const [id, cand] of localCandidateEdits) {
      merged.set(id, cand);
    }
    return [...merged.values()];
  }, [initialCandidates, localCandidateEdits]);

  const selectedCandidate = useMemo(
    () => candidatesList.find((c) => c.id === selectedCandidateId) ?? fallbackCandidate,
    [candidatesList, selectedCandidateId, fallbackCandidate],
  );

  const handleCandidateUpserted = useCallback(
    (saved: CandidateDTO) => {
      setLocalCandidateEdits((prev) => {
        const next = new Map(prev);
        next.set(saved.id, saved);
        return next;
      });
      onStatus?.(`Updated candidate "${saved.fullName}".`);
    },
    [onStatus],
  );

  return { candidatesList, selectedCandidate, handleCandidateUpserted };
}
