import type { jsPDF } from "jspdf";
import {
  TAXHOA_HEADER_RULE_Y,
  TAXHOA_LAYOUT as L,
  type TaxhoaTableRow,
  type TaxhoaTextRun,
} from "@/lib/taxhoa/letter-content";
import type { TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import type { PdfAssetMap } from "./types";
import {
  drawTaxhoaTextLine,
  setTaxhoaStyle,
  TAXHOA_ACCENT,
  TAXHOA_INK,
  TAXHOA_MUTED,
  TAXHOA_RULE,
  TAXHOA_TEXT,
  type ResolvedTaxhoaFonts,
} from "./taxhoa-primitives";

export {
  drawTaxhoaTextLine,
  registerTaxhoaFonts,
  setTaxhoaStyle,
  TAXHOA_ACCENT,
  TAXHOA_INK,
  TAXHOA_TEXT,
  type ResolvedTaxhoaFonts,
} from "./taxhoa-primitives";

export function drawTaxhoaRichParagraph(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  runs: TaxhoaTextRun[];
  x: number;
  top: number;
  maxWidth: number;
  fontSize: number;
  lineHeight: number;
}): number {
  const { doc, fonts, runs, x, top, maxWidth, fontSize, lineHeight } = params;

  const tokens: Array<{ word: string; bold: boolean }> = [];
  for (const run of runs) {
    for (const part of run.text.split(/(\s+)/)) {
      if (part.length > 0) tokens.push({ word: part, bold: Boolean(run.bold) });
    }
  }

  let cursorX = x;
  let lineTop = top;

  for (const token of tokens) {
    setTaxhoaStyle(
      doc,
      fonts,
      token.bold ? "semibold" : "normal",
      fontSize,
      token.bold ? TAXHOA_INK : TAXHOA_TEXT,
    );
    const w = doc.getTextWidth(token.word);
    if (token.word.trim().length > 0 && cursorX + w > x + maxWidth && cursorX > x) {
      cursorX = x;
      lineTop += lineHeight;
    }
    if (cursorX === x && token.word.trim().length === 0) continue;
    drawTaxhoaTextLine(doc, token.word, cursorX, lineTop, lineHeight);
    cursorX += w;
  }

  return lineTop + lineHeight;
}

export function drawTaxhoaHeaderAndFooter(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  taxhoa: TaxhoaSettingsDTO;
  headerDate: string;
  assets: PdfAssetMap;
}): void {
  const { doc, fonts, taxhoa, headerDate, assets } = params;
  const { header, footer, marginX, page } = L;
  const right = page.width - marginX;

  const logo = assets["/taxhoa/logo.svg"];
  if (logo) {
    doc.addImage(
      logo.dataUrl,
      logo.format,
      marginX,
      header.top,
      header.logo.width,
      header.logo.height,
    );
  } else {
    setTaxhoaStyle(doc, fonts, "bold", 20, TAXHOA_INK);
    drawTaxhoaTextLine(doc, taxhoa.companyShort, marginX, header.top, header.logo.height);
  }

  const taglineTop = header.top + header.logo.height + header.taglineGap;
  setTaxhoaStyle(doc, fonts, "normal", header.tagline.fontSize, TAXHOA_MUTED);
  drawTaxhoaTextLine(doc, taxhoa.brandTagline, marginX, taglineTop, header.tagline.lineHeight);

  const dateTop = header.top + (header.logo.height - header.date.lineHeight) / 2;
  setTaxhoaStyle(doc, fonts, "semibold", header.date.fontSize, TAXHOA_INK);
  drawTaxhoaTextLine(doc, `Date: ${headerDate}`, right, dateTop, header.date.lineHeight, "right");

  doc.setDrawColor(TAXHOA_RULE[0], TAXHOA_RULE[1], TAXHOA_RULE[2]);
  doc.setLineWidth(0.75);
  doc.line(marginX, TAXHOA_HEADER_RULE_Y, right, TAXHOA_HEADER_RULE_Y);

  const footerTop = page.height - footer.bottom - footer.lineHeight;
  const footerRuleY = footerTop - footer.ruleGap;
  doc.line(marginX, footerRuleY, right, footerRuleY);
  setTaxhoaStyle(doc, fonts, "normal", footer.fontSize, TAXHOA_MUTED);
  drawTaxhoaTextLine(doc, taxhoa.orgAddress, marginX, footerTop, footer.lineHeight);
  setTaxhoaStyle(doc, fonts, "semibold", footer.fontSize, TAXHOA_ACCENT);
  drawTaxhoaTextLine(doc, taxhoa.supportEmail, right, footerTop, footer.lineHeight, "right");
}

export function drawTaxhoaSignatoryBlock(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  taxhoa: TaxhoaSettingsDTO;
  assets: PdfAssetMap;
  top: number;
}): void {
  const { doc, fonts, taxhoa, assets, top } = params;
  const { signature: S, marginX } = L;
  const seal = assets["/taxhoa/seal.png"];
  const sign = assets["/taxhoa/sign.png"];
  const signTop = top + (S.seal.height - S.sign.height) / 2;

  if (seal) doc.addImage(seal.dataUrl, seal.format, marginX, top, S.seal.width, S.seal.height);
  if (sign) {
    doc.addImage(
      sign.dataUrl,
      sign.format,
      marginX + S.seal.width + S.imageGap,
      signTop,
      S.sign.width,
      S.sign.height,
    );
  }

  const nameTop = top + S.seal.height + S.nameGap;
  setTaxhoaStyle(doc, fonts, "semibold", S.name.fontSize, TAXHOA_INK);
  drawTaxhoaTextLine(doc, taxhoa.founderName, marginX, nameTop, S.name.lineHeight);
  setTaxhoaStyle(doc, fonts, "normal", S.meta.fontSize, TAXHOA_MUTED);
  let metaTop = nameTop + S.name.lineHeight;
  for (const line of [taxhoa.founderTitle, taxhoa.company]) {
    drawTaxhoaTextLine(doc, line, marginX, metaTop, S.meta.lineHeight);
    metaTop += S.meta.lineHeight;
  }
}

export function drawTaxhoaSummaryTable(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  columns: readonly [string, string, string];
  rows: TaxhoaTableRow[];
  footnote?: string;
  x: number;
  top: number;
  maxWidth: number;
}): number {
  const { doc, fonts, columns, rows, footnote, x, top, maxWidth } = params;
  const padX = 10;
  const padY = 6;
  const colWidths = [maxWidth * 0.42, maxWidth * 0.28, maxWidth * 0.3];
  const colX = [x, x + colWidths[0], x + colWidths[0] + colWidths[1]];
  const headerHeight = 25;
  const headerFontSize = 8.5;
  const cellFontSize = 9.25;
  const cellLineHeight = 12.5;

  let cursorY = top;

  // Header band
  doc.setFillColor(240, 253, 250);
  doc.rect(x, cursorY, maxWidth, headerHeight, "F");
  setTaxhoaStyle(doc, fonts, "semibold", headerFontSize, TAXHOA_INK);
  drawTaxhoaTextLine(doc, columns[0], colX[0] + padX, cursorY, headerHeight, "left");
  drawTaxhoaTextLine(doc, columns[1], colX[2] - padX, cursorY, headerHeight, "right");
  drawTaxhoaTextLine(doc, columns[2], x + maxWidth - padX, cursorY, headerHeight, "right");
  cursorY += headerHeight;

  doc.setDrawColor(TAXHOA_ACCENT[0], TAXHOA_ACCENT[1], TAXHOA_ACCENT[2]);
  doc.setLineWidth(1);
  doc.line(x, cursorY, x + maxWidth, cursorY);

  rows.forEach((row, index) => {
    setTaxhoaStyle(doc, fonts, row.highlight ? "semibold" : "normal", cellFontSize, TAXHOA_INK);
    const labelLines: string[] = doc.splitTextToSize(row.label, colWidths[0] - padX * 2);
    const prevLines: string[] = doc.splitTextToSize(row.previous, colWidths[1] - padX * 2);
    const revLines: string[] = doc.splitTextToSize(row.revised, colWidths[2] - padX * 2);
    const lineCount = Math.max(labelLines.length, prevLines.length, revLines.length, 1);
    const rowHeight = Math.max(24, lineCount * cellLineHeight + padY * 2);

    if (row.highlight) {
      doc.setFillColor(248, 250, 252);
      doc.rect(x, cursorY, maxWidth, rowHeight, "F");
    }

    const blockHeight = lineCount * cellLineHeight;
    const textStartTop = cursorY + (rowHeight - blockHeight) / 2;

    setTaxhoaStyle(doc, fonts, row.highlight ? "semibold" : "medium", cellFontSize, TAXHOA_INK);
    labelLines.forEach((line, i) => {
      drawTaxhoaTextLine(
        doc,
        line,
        colX[0] + padX,
        textStartTop + i * cellLineHeight,
        cellLineHeight,
      );
    });

    setTaxhoaStyle(doc, fonts, row.highlight ? "medium" : "normal", cellFontSize, TAXHOA_TEXT);
    prevLines.forEach((line, i) => {
      drawTaxhoaTextLine(
        doc,
        line,
        colX[2] - padX,
        textStartTop + i * cellLineHeight,
        cellLineHeight,
        "right",
      );
    });

    setTaxhoaStyle(
      doc,
      fonts,
      row.highlight ? "semibold" : "medium",
      cellFontSize,
      row.highlight ? TAXHOA_ACCENT : TAXHOA_INK,
    );
    revLines.forEach((line, i) => {
      drawTaxhoaTextLine(
        doc,
        line,
        x + maxWidth - padX,
        textStartTop + i * cellLineHeight,
        cellLineHeight,
        "right",
      );
    });

    cursorY += rowHeight;
    if (index < rows.length - 1) {
      doc.setDrawColor(TAXHOA_RULE[0], TAXHOA_RULE[1], TAXHOA_RULE[2]);
      doc.setLineWidth(0.6);
      doc.line(x, cursorY, x + maxWidth, cursorY);
    }
  });

  // Outer border
  doc.setDrawColor(TAXHOA_RULE[0], TAXHOA_RULE[1], TAXHOA_RULE[2]);
  doc.setLineWidth(0.75);
  doc.rect(x, top, maxWidth, cursorY - top, "S");

  if (footnote) {
    cursorY += 6;
    setTaxhoaStyle(doc, fonts, "normal", 8, TAXHOA_MUTED);
    const wrapped: string[] = doc.splitTextToSize(footnote, maxWidth);
    for (const line of wrapped) {
      drawTaxhoaTextLine(doc, line, x, cursorY, 11);
      cursorY += 11;
    }
  }

  return cursorY;
}
