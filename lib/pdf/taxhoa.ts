import { jsPDF } from "jspdf";
import {
  buildTaxhoaLetterDocument,
  TAXHOA_CONTENT_TOP,
  TAXHOA_HEADER_RULE_Y,
  TAXHOA_LAYOUT as L,
  type TaxhoaTextRun,
} from "@/lib/taxhoa/letter-content";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import type { PdfAssetMap, PdfFontMap, PdfFontStyle } from "./types";

type Rgb = readonly [number, number, number];

const INK: Rgb = [15, 23, 42]; // slate-900
const TEXT: Rgb = [51, 65, 85]; // slate-700
const MUTED: Rgb = [71, 85, 105]; // slate-600
const RULE: Rgb = [226, 232, 240]; // slate-200
const ACCENT: Rgb = [15, 118, 110]; // teal-700

interface ResolvedTaxhoaFonts {
  family: string;
  isCustom: boolean;
  registeredStyles: Set<string>;
}

function registerTaxhoaFonts(doc: jsPDF, fonts?: PdfFontMap): ResolvedTaxhoaFonts {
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

function setFont(doc: jsPDF, fonts: ResolvedTaxhoaFonts, style: PdfFontStyle): void {
  if (fonts.isCustom) {
    if (fonts.registeredStyles.has(style)) {
      doc.setFont(fonts.family, style);
      return;
    }
    const fallback = style === "semibold" ? "bold" : "normal";
    doc.setFont(fonts.family, fonts.registeredStyles.has(fallback) ? fallback : "normal");
    return;
  }
  const builtin =
    style === "bold" || style === "semibold" ? "bold" : style === "italic" ? "italic" : "normal";
  doc.setFont(fonts.family, builtin);
}

/** Draw one line of text centred in a line box whose top is `top` (matches CSS half-leading). */
function textLine(
  doc: jsPDF,
  text: string,
  x: number,
  top: number,
  lineHeight: number,
  align: "left" | "right" = "left",
): void {
  doc.text(text, x, top + lineHeight / 2, { baseline: "middle", align });
}

function style(
  doc: jsPDF,
  fonts: ResolvedTaxhoaFonts,
  fontStyle: PdfFontStyle,
  fontSize: number,
  color: Rgb,
): void {
  setFont(doc, fonts, fontStyle);
  doc.setFontSize(fontSize);
  doc.setTextColor(color[0], color[1], color[2]);
}

/** Word-wraps mixed regular/semibold runs. Returns the top of the line box after the paragraph. */
function drawRichParagraph(params: {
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
    style(doc, fonts, token.bold ? "semibold" : "normal", fontSize, token.bold ? INK : TEXT);
    const w = doc.getTextWidth(token.word);
    if (token.word.trim().length > 0 && cursorX + w > x + maxWidth && cursorX > x) {
      cursorX = x;
      lineTop += lineHeight;
    }
    if (cursorX === x && token.word.trim().length === 0) continue;
    textLine(doc, token.word, cursorX, lineTop, lineHeight);
    cursorX += w;
  }

  return lineTop + lineHeight;
}

function drawHeaderAndFooter(params: {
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
    style(doc, fonts, "bold", 20, INK);
    textLine(doc, taxhoa.companyShort, marginX, header.top, header.logo.height);
  }

  const taglineTop = header.top + header.logo.height + header.taglineGap;
  style(doc, fonts, "normal", header.tagline.fontSize, MUTED);
  textLine(doc, taxhoa.brandTagline, marginX, taglineTop, header.tagline.lineHeight);

  const dateTop = header.top + (header.logo.height - header.date.lineHeight) / 2;
  style(doc, fonts, "semibold", header.date.fontSize, INK);
  textLine(doc, `Date: ${headerDate}`, right, dateTop, header.date.lineHeight, "right");

  doc.setDrawColor(RULE[0], RULE[1], RULE[2]);
  doc.setLineWidth(0.75);
  doc.line(marginX, TAXHOA_HEADER_RULE_Y, right, TAXHOA_HEADER_RULE_Y);

  const footerTop = page.height - footer.bottom - footer.lineHeight;
  const footerRuleY = footerTop - footer.ruleGap;
  doc.line(marginX, footerRuleY, right, footerRuleY);
  style(doc, fonts, "normal", footer.fontSize, MUTED);
  textLine(doc, taxhoa.orgAddress, marginX, footerTop, footer.lineHeight);
  style(doc, fonts, "semibold", footer.fontSize, ACCENT);
  textLine(doc, taxhoa.supportEmail, right, footerTop, footer.lineHeight, "right");
}

function drawSignatoryBlock(params: {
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

  if (seal) {
    doc.addImage(seal.dataUrl, seal.format, marginX, top, S.seal.width, S.seal.height);
  }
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
  style(doc, fonts, "semibold", S.name.fontSize, INK);
  textLine(doc, taxhoa.founderName, marginX, nameTop, S.name.lineHeight);
  style(doc, fonts, "normal", S.meta.fontSize, MUTED);
  let metaTop = nameTop + S.name.lineHeight;
  for (const line of [taxhoa.founderTitle, taxhoa.company]) {
    textLine(doc, line, marginX, metaTop, S.meta.lineHeight);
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
    style(doc, fonts, "medium", S.meta.fontSize, MUTED);
    textLine(doc, "Signature of the Candidate", colX, nameTop, S.name.lineHeight);
  }
}

export function buildTaxhoaPdf(params: {
  letter: TaxhoaLetterDTO;
  taxhoa: TaxhoaSettingsDTO;
  assets: PdfAssetMap;
  fonts?: PdfFontMap;
}): jsPDF {
  const { letter, taxhoa, assets, fonts: customFonts } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const fonts = registerTaxhoaFonts(doc, customFonts);
  const model = buildTaxhoaLetterDocument(letter, taxhoa);
  const { marginX, page, gap } = L;
  const contentWidth = page.width - marginX * 2;

  doc.setProperties({
    title: `${letter.titlePrefix}${taxhoa.candidate.fullName}`,
    author: taxhoa.pdfAuthor,
    creator: taxhoa.pdfCreator,
    subject: letter.subject,
  });

  drawHeaderAndFooter({ doc, fonts, taxhoa, headerDate: model.headerDate, assets });

  let top = TAXHOA_CONTENT_TOP;

  if (model.recipientLines) {
    model.recipientLines.forEach((line, i) => {
      style(doc, fonts, i === 1 ? "semibold" : "normal", L.body.fontSize, i === 1 ? INK : TEXT);
      textLine(doc, line, marginX, top, L.body.lineHeight);
      top += L.body.lineHeight;
    });
    top += gap.lg;
  }

  if (model.subjectBanner) {
    style(doc, fonts, "semibold", L.subject.fontSize, INK);
    textLine(doc, model.subjectBanner.prefix, marginX, top, L.subject.lineHeight);
    const prefixW = doc.getTextWidth(model.subjectBanner.prefix);
    doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    textLine(doc, model.subjectBanner.highlight, marginX + prefixW, top, L.subject.lineHeight);
    top += L.subject.lineHeight + gap.lg;
  }

  if (model.headingTitle) {
    const { heading } = L;
    style(doc, fonts, "bold", heading.fontSize, INK);
    textLine(doc, model.headingTitle, marginX, top, heading.lineHeight);
    top += heading.lineHeight + heading.ruleGap;
    doc.setFillColor(ACCENT[0], ACCENT[1], ACCENT[2]);
    doc.rect(marginX, top, heading.ruleWidth, heading.ruleHeight, "F");
    top += heading.ruleHeight + gap.xl;
  }

  style(doc, fonts, "semibold", L.salutation.fontSize, INK);
  textLine(doc, model.salutation, marginX, top, L.salutation.lineHeight);
  top += L.salutation.lineHeight + gap.md;

  for (const block of model.blocks) {
    if (block.kind === "paragraph") {
      top = drawRichParagraph({
        doc,
        fonts,
        runs: block.runs,
        x: marginX,
        top,
        maxWidth: contentWidth,
        fontSize: block.fontSize,
        lineHeight: block.lineHeight,
      });
    } else {
      style(doc, fonts, "semibold", block.fontSize, INK);
      textLine(doc, block.label, marginX, top, block.lineHeight);
      top += block.lineHeight + gap.xs;
      style(doc, fonts, "normal", block.fontSize, TEXT);
      block.items.forEach((item, i) => {
        const textX = marginX + L.bulletIndent;
        textLine(doc, "•", marginX + 4, top, block.lineHeight);
        const wrapped: string[] = doc.splitTextToSize(item, contentWidth - L.bulletIndent);
        for (const line of wrapped) {
          textLine(doc, line, textX, top, block.lineHeight);
          top += block.lineHeight;
        }
        if (i < block.items.length - 1) top += gap.xs;
      });
    }
    top += block.spaceAfter;
  }

  style(doc, fonts, "medium", L.body.fontSize, TEXT);
  textLine(doc, model.closing, marginX, top, L.body.lineHeight);
  top += L.body.lineHeight + L.signature.topGap;

  drawSignatoryBlock({ doc, fonts, taxhoa, assets, top, dual: model.dualSignatory });

  return doc;
}
