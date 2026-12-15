import type { jsPDF } from "jspdf";
import type { PdfFontMap, PdfFontStyle } from "./types";

export type TaxhoaRgb = readonly [number, number, number];

export const TAXHOA_INK: TaxhoaRgb = [15, 23, 42];
export const TAXHOA_TEXT: TaxhoaRgb = [51, 65, 85];
export const TAXHOA_MUTED: TaxhoaRgb = [71, 85, 105];
export const TAXHOA_RULE: TaxhoaRgb = [226, 232, 240];
export const TAXHOA_ACCENT: TaxhoaRgb = [15, 118, 110];

export interface ResolvedTaxhoaFonts {
  family: string;
  isCustom: boolean;
  registeredStyles: Set<string>;
}

export function registerTaxhoaFonts(doc: jsPDF, fonts?: PdfFontMap): ResolvedTaxhoaFonts {
  const registeredStyles = new Set<string>();
  let isCustom = false;

  for (const font of fonts ?? []) {
    doc.addFileToVFS(font.vfsFileName, font.base64);
    doc.addFont(font.vfsFileName, font.family, font.style);
    registeredStyles.add(font.style);
    if (font.family === "Inter") isCustom = true;
  }

  return { family: isCustom ? "Inter" : "helvetica", isCustom, registeredStyles };
}

function setFont(doc: jsPDF, fonts: ResolvedTaxhoaFonts, fontStyle: PdfFontStyle): void {
  if (fonts.isCustom) {
    if (fonts.registeredStyles.has(fontStyle)) {
      doc.setFont(fonts.family, fontStyle);
      return;
    }
    const fallback = fontStyle === "semibold" ? "bold" : "normal";
    doc.setFont(fonts.family, fonts.registeredStyles.has(fallback) ? fallback : "normal");
    return;
  }
  const builtin =
    fontStyle === "bold" || fontStyle === "semibold"
      ? "bold"
      : fontStyle === "italic"
        ? "italic"
        : "normal";
  doc.setFont(fonts.family, builtin);
}

export function drawTaxhoaTextLine(
  doc: jsPDF,
  text: string,
  x: number,
  top: number,
  lineHeight: number,
  align: "left" | "right" = "left",
): void {
  doc.text(text, x, top + lineHeight / 2, { baseline: "middle", align });
}

export function setTaxhoaStyle(
  doc: jsPDF,
  fonts: ResolvedTaxhoaFonts,
  fontStyle: PdfFontStyle,
  fontSize: number,
  color: TaxhoaRgb,
): void {
  setFont(doc, fonts, fontStyle);
  doc.setFontSize(fontSize);
  doc.setTextColor(color[0], color[1], color[2]);
}
