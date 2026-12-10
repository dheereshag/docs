import type { CandidateDTO } from "@/lib/types/candidate";

export function formatCandidateCityStatePin(
  candidate: Pick<CandidateDTO, "city" | "state" | "pinCode">,
): string {
  return `${candidate.city}, ${candidate.state}, ${candidate.pinCode}`;
}

export function formatCandidateMultilineAddress(
  candidate: Pick<CandidateDTO, "addressLine1" | "city" | "state" | "pinCode">,
): string {
  return `${candidate.addressLine1},\n${candidate.city},\n${candidate.state} - ${candidate.pinCode}`;
}

export function toSafeFileSegment(name: string, fallback = "Candidate"): string {
  const cleaned = name.trim().replace(/\s+/g, "_");
  return cleaned || fallback;
}
