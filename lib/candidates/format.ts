import type { CandidateDTO } from "@/lib/types/candidate";

export function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function collapseMultilineWhitespace(value: string): string {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/[ \t]+/g, " "))
    .filter((line) => line.length > 0)
    .join("\n");
}

export function deriveCandidateFullName(
  candidate: Pick<CandidateDTO, "firstName" | "middleName" | "lastName">,
): string {
  return [candidate.firstName, candidate.middleName, candidate.lastName]
    .map((part) => collapseWhitespace(part ?? ""))
    .filter(Boolean)
    .join(" ");
}

export function formatCandidateCityStatePin(
  candidate: Pick<CandidateDTO, "city" | "state" | "pinCode">,
): string {
  return `${candidate.city}, ${candidate.state}, ${candidate.pinCode}`;
}

export function formatCandidateMultilineAddress(
  candidate: Pick<CandidateDTO, "addressLine1" | "city" | "state" | "pinCode"> & {
    addressLine2?: string;
  },
  options: { includeCity?: boolean } = {},
): string {
  const { includeCity = true } = options;
  const lines = [candidate.addressLine1];
  if (candidate.addressLine2?.trim()) {
    lines.push(candidate.addressLine2.trim());
  }
  if (includeCity && candidate.city.trim()) {
    lines.push(candidate.city.trim());
  }
  return `${lines.join(",\n")},\n${candidate.state} - ${candidate.pinCode}`;
}

export function toSafeFileSegment(name: string, fallback = "Candidate"): string {
  const cleaned = name.trim().replace(/\s+/g, "_");
  return cleaned || fallback;
}
