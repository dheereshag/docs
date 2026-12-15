import type { jsPDF } from "jspdf";
import {
  TAXHOA_HEADER_RULE_Y,
  TAXHOA_LAYOUT as L,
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
  dual: boolean;
}): void {
  const { doc, fonts, taxhoa, assets, top, dual } = params;
  const { signature: S, marginX, page } = L;
  const seal = assets["/taxhoa/seal.png"];
  const sign = assets["/taxhoa/sign.png"];
  const candidateSign = assets["/taxhoa/candidate-sign.png"];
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

  if (dual) {
    const colX = page.width - marginX - S.candidateColumnWidth;
    if (candidateSign) {
      doc.addImage(
        candidateSign.dataUrl,
        candidateSign.format,
        colX,
        signTop,
        S.candidateSign.width,
        S.candidateSign.height,
      );
    }
    setTaxhoaStyle(doc, fonts, "medium", S.meta.fontSize, TAXHOA_MUTED);
    drawTaxhoaTextLine(doc, "Signature of the Candidate", colX, nameTop, S.name.lineHeight);
  }
}
