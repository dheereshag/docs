import type { jsPDF } from "jspdf";

export function normalizeIdfcParticulars(details: string): string {
  return details.replace(/[^\S\r\n]+\//g, "/");
}

function wrapSegmentBeforeSlash(doc: jsPDF, segment: string, maxWidth: number): string[] {
  const spaceTokens = segment
    .trim()
    .split(/[ \t]+/)
    .filter(Boolean);
  if (spaceTokens.length === 0) return [];

  const pieces: Array<{ text: string; joinWithSpace: boolean }> = [];
  for (const token of spaceTokens) {
    const slashParts = token.split(/(?=\/)/).filter(Boolean);
    slashParts.forEach((part, idx) => {
      pieces.push({ text: part, joinWithSpace: idx === 0 });
    });
  }

  const lines: string[] = [];
  let current = "";

  const pushPiece = (text: string): void => {
    if (doc.getTextWidth(text) <= maxWidth) {
      current = text;
      return;
    }
    const splitChunks: string[] = doc.splitTextToSize(text, maxWidth);
    for (let i = 0; i < splitChunks.length - 1; i++) {
      lines.push(splitChunks[i]!);
    }
    current = splitChunks[splitChunks.length - 1] ?? "";
  };

  for (const piece of pieces) {
    if (!current) {
      pushPiece(piece.text);
      continue;
    }
    const candidate = piece.joinWithSpace ? `${current} ${piece.text}` : `${current}${piece.text}`;
    if (doc.getTextWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      pushPiece(piece.text);
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function wrapIdfcParticulars(doc: jsPDF, details: string, maxWidth: number): string[] {
  const normalized = normalizeIdfcParticulars(details);
  const segments = normalized.split(/\r?\n/);
  const result: string[] = [];
  for (const segment of segments) {
    const wrapped = wrapSegmentBeforeSlash(doc, segment, maxWidth);
    if (wrapped.length > 0) {
      result.push(...wrapped);
    } else if (segments.length > 1) {
      result.push("");
    }
  }
  return result.length > 0 ? result : [""];
}

export function measureIdfcTransactionRow(
  doc: jsPDF,
  details: string,
  particularsColWidth: number,
): { wrappedDetails: string[]; rowHeight: number } {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const wrappedDetails = wrapIdfcParticulars(doc, details, particularsColWidth - 14);
  const rowHeight = Math.max(25, wrappedDetails.length * 10 + 5);
  return { wrappedDetails, rowHeight };
}
