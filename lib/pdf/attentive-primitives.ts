import type { jsPDF } from "jspdf";
import { ATTENTIVE_FIXED } from "@/lib/attentive/constants";
import { ATTENTIVE_LAYOUT as L, type AttentiveRun } from "@/lib/attentive/letter-content";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import type { PdfAssetMap } from "./types";

export const ATTENTIVE_BLACK = [0, 0, 0] as const;
export const ATTENTIVE_TEXT = [24, 24, 27] as const;
export const ATTENTIVE_WHITE = [255, 255, 255] as const;
export const ATTENTIVE_BORDER = [100, 100, 100] as const;

export function drawAttentiveLogoAndFooter(params: {
  doc: jsPDF;
  data: AttentiveSettingsDTO;
  assets: PdfAssetMap;
}): void {
  const { doc, data, assets } = params;
  const logo = assets["/attentive/logo.png"];
  if (logo) {
    doc.addImage(logo.dataUrl, logo.format, L.logo.x, L.logo.y, L.logo.width, L.logo.height);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...ATTENTIVE_BLACK);
    doc.text("Attentive", L.logo.x + L.logo.width, L.logo.y + 18, { align: "right" });
  }

  const { ruleLeft, ruleRight, ruleY, ruleHeight } = L.footer;
  const centerX = L.page.width / 2;
  doc.setFillColor(...ATTENTIVE_FIXED.footerGoldRgb);
  doc.rect(ruleLeft, ruleY, ruleRight - ruleLeft, ruleHeight, "F");

  doc.setTextColor(...ATTENTIVE_BLACK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(data.companyName, centerX, ruleY + 15.5, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  doc.text(data.companyAddressLine1, centerX, ruleY + 27.5, { align: "center" });

  const line2 = data.companyAddressLine2;
  const splitIdx = line2.indexOf("Phone :");
  if (splitIdx > 0) {
    const leftPart = line2.slice(0, splitIdx);
    const rightPart = line2.slice(splitIdx);
    doc.setFont("helvetica", "normal");
    const leftW = doc.getTextWidth(leftPart);
    doc.setFont("helvetica", "bold");
    const rightW = doc.getTextWidth(rightPart);
    const startX = centerX - (leftW + rightW) / 2;
    doc.setFont("helvetica", "normal");
    doc.text(leftPart, startX, ruleY + 38.5);
    doc.setFont("helvetica", "bold");
    doc.text(rightPart, startX + leftW, ruleY + 38.5);
  } else {
    doc.text(line2, centerX, ruleY + 38.5, { align: "center" });
  }
}

export function drawAttentiveRichParagraph(params: {
  doc: jsPDF;
  runs: AttentiveRun[];
  x: number;
  y: number;
  maxWidth: number;
  fontSize?: number;
  lineHeight?: number;
}): number {
  const { doc, runs, x, y, maxWidth, fontSize = 9.5, lineHeight = 13.5 } = params;

  type Token = { text: string; bold: boolean; sup: boolean; width: number };
  const tokens: Token[] = [];
  for (const run of runs) {
    const bold = Boolean(run.bold);
    const sup = Boolean(run.sup);
    const size = sup ? fontSize * 0.65 : fontSize;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (!part) continue;
      tokens.push({ text: part, bold, sup, width: doc.getTextWidth(part) });
    }
  }

  let cursorX = x;
  let lineY = y;
  doc.setTextColor(...ATTENTIVE_TEXT);

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (!token) continue;
    const isSpace = token.text.trim().length === 0;
    if (!isSpace && cursorX > x) {
      let wordWidth = token.width;
      let j = i + 1;
      while (j < tokens.length && tokens[j] && tokens[j].text.trim().length > 0 && tokens[j].sup) {
        wordWidth += tokens[j].width;
        j += 1;
      }
      if (cursorX + wordWidth > x + maxWidth) {
        cursorX = x;
        lineY += lineHeight;
      }
    }
    if (cursorX === x && isSpace) continue;

    const size = token.sup ? fontSize * 0.65 : fontSize;
    doc.setFont("helvetica", token.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.text(token.text, cursorX, token.sup ? lineY - fontSize * 0.34 : lineY);
    cursorX += token.width;
  }

  return lineY + lineHeight;
}

export function drawAttentiveAcceptanceBlock(params: {
  doc: jsPDF;
  x: number;
  y: number;
  sigX: number;
}): number {
  const { doc, x, y, sigX } = params;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...ATTENTIVE_TEXT);
  doc.text(
    "I agree to accept the employment on the terms and conditions mentioned in the letter",
    x,
    y,
  );
  doc.text("Name:", x, y + 26);
  doc.text("Signature:", sigX, y + 26);
  doc.text("Place:", x, y + 52);
  doc.text("Date:", sigX, y + 52);
  return y + 66;
}
