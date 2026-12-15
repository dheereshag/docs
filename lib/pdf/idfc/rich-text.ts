import type { jsPDF } from "jspdf";

export interface IdfcTextRun {
  text: string;
  url?: string;
}

interface TextToken {
  word: string;
  url?: string;
}

const LINK_RGB: [number, number, number] = [0, 0, 238];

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
    fontSize = 8.5,
    underlineLinks = true,
  } = params;

  const tokens: TextToken[] = [];
  for (const run of runs) {
    for (const part of run.text.trim().split(/\s+/)) {
      if (part) tokens.push({ word: part, url: run.url });
    }
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(fontSize);

  const lines: TextToken[][] = [];
  let currentLine: TextToken[] = [];
  let currentWidth = 0;
  const spaceW = doc.getTextWidth(" ") * 1.18;

  for (const token of tokens) {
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
    for (let i = 0; i < line.length; i++) {
      if (i > 0) cursorX += spaceW;
      const tok = line[i]!;
      const tokW = doc.getTextWidth(tok.word);
      if (tok.url) {
        doc.setTextColor(...LINK_RGB);
        doc.text(tok.word, cursorX, y);
        if (underlineLinks) {
          doc.setDrawColor(...LINK_RGB);
          doc.setLineWidth(0.5);
          doc.line(cursorX, y + 1.4, cursorX + tokW, y + 1.4);
        }
        doc.link(cursorX, y - fontSize * 0.85, tokW, fontSize + 2, { url: tok.url });
      } else {
        doc.setTextColor(0, 0, 0);
        doc.text(tok.word, cursorX, y);
      }
      cursorX += tokW;
    }
    y += lineHeight;
  }

  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);
  return y;
}
