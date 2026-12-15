import type { jsPDF } from "jspdf";

export interface IdfcTextRun {
  text: string;
  url?: string;
}

interface TextToken {
  word: string;
  url?: string;
  newline?: boolean;
}

const LINK_RGB: [number, number, number] = [0, 0, 255];

/** Draws a word-wrapped paragraph with inline blue underlined hyperlinks and returns next Y. */
export function drawIdfcRichParagraph(params: {
  doc: jsPDF;
  runs: IdfcTextRun[];
  x: number;
  startY: number;
  maxWidth: number;
  lineHeight: number;
  fontSize?: number;
  underlineLinks?: boolean;
}): number {
  const {
    doc,
    runs,
    x,
    startY,
    maxWidth,
    lineHeight,
    fontSize = 9,
    underlineLinks = true,
  } = params;

  const tokens: TextToken[] = [];
  for (const run of runs) {
    const segments = run.text.split("\n");
    segments.forEach((segment, segIdx) => {
      if (segIdx > 0) tokens.push({ word: "", newline: true });
      for (const part of segment.trim().split(/\s+/)) {
        if (part) tokens.push({ word: part, url: run.url });
      }
    });
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(fontSize);

  const lines: TextToken[][] = [];
  let currentLine: TextToken[] = [];
  let currentWidth = 0;
  const spaceW = doc.getTextWidth(" ");

  for (const token of tokens) {
    if (token.newline) {
      lines.push(currentLine);
      currentLine = [];
      currentWidth = 0;
      continue;
    }
    const wordW = doc.getTextWidth(token.word);
    const addedW = currentLine.length > 0 ? spaceW + wordW : wordW;
    if (currentLine.length > 0 && currentWidth + addedW > maxWidth) {
      lines.push(currentLine);
      currentLine = [token];
      currentWidth = wordW;
    } else {
      currentLine.push(token);
      currentWidth += addedW;
    }
  }
  if (currentLine.length > 0) lines.push(currentLine);

  let y = startY;
  for (const line of lines) {
    let cursorX = x;
    let idx = 0;
    while (idx < line.length) {
      if (idx > 0) cursorX += spaceW * 1.35;
      const firstTok = line[idx]!;
      if (firstTok.url) {
        const tokW = doc.getTextWidth(firstTok.word);
        const visualW = tokW + Math.min(1.5, firstTok.word.length * 0.018);
        doc.setTextColor(...LINK_RGB);
        doc.text(firstTok.word, cursorX, y);
        if (underlineLinks) {
          doc.setDrawColor(...LINK_RGB);
          doc.setLineWidth(0.75);
          doc.line(cursorX, y + 1.0, cursorX + visualW, y + 1.0);
        }
        doc.link(cursorX, y - fontSize * 0.85, visualW, fontSize + 2, { url: firstTok.url });
        cursorX += visualW;
        idx += 1;
        continue;
      }

      const plainWords: string[] = [];
      while (idx < line.length && !line[idx]!.url) {
        plainWords.push(line[idx]!.word);
        idx += 1;
      }
      const chunkText = plainWords.join(" ");
      doc.setTextColor(0, 0, 0);
      doc.text(chunkText, cursorX, y);
      const chunkW = doc.getTextWidth(chunkText);
      const renderDrift = Math.min(
        1.5,
        Math.max(0, plainWords.length - 1) * 0.1 + chunkText.length * 0.01,
      );
      cursorX += chunkW + renderDrift;
    }
    y += lineHeight;
  }

  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);
  return y;
}
