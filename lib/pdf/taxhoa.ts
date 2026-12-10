import { jsPDF } from "jspdf";
import { buildTaxhoaLetterDocument, type TaxhoaTextRun } from "@/lib/taxhoa/letter-content";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import type { PdfAssetMap, PdfFontMap, PdfFontStyle } from "./types";

interface ResolvedTaxhoaFonts {
  serifFamily: string;
  sansFamily: string;
  hasCustomSerif: boolean;
  hasCustomSans: boolean;
  registeredStyles: Set<string>;
}

function registerTaxhoaFonts(doc: jsPDF, fonts?: PdfFontMap): ResolvedTaxhoaFonts {
  const registeredStyles = new Set<string>();
  let hasCustomSerif = false;
  let hasCustomSans = false;

  if (fonts && fonts.length > 0) {
    for (const font of fonts) {
      doc.addFileToVFS(font.vfsFileName, font.base64);
      doc.addFont(font.vfsFileName, font.family, font.style);
      registeredStyles.add(`${font.family}:${font.style}`);
      if (font.family === "EBGaramond") hasCustomSerif = true;
      if (font.family === "Inter") hasCustomSans = true;
    }
  }

  return {
    serifFamily: hasCustomSerif ? "EBGaramond" : "times",
    sansFamily: hasCustomSans ? "Inter" : "helvetica",
    hasCustomSerif,
    hasCustomSans,
    registeredStyles,
  };
}

function setRoleFont(
  doc: jsPDF,
  fonts: ResolvedTaxhoaFonts,
  role: "serif" | "sans",
  style: PdfFontStyle,
): void {
  const family = role === "serif" ? fonts.serifFamily : fonts.sansFamily;
  const isCustom = role === "serif" ? fonts.hasCustomSerif : fonts.hasCustomSans;

  if (isCustom) {
    if (fonts.registeredStyles.has(`${family}:${style}`)) {
      doc.setFont(family, style);
      return;
    }
    if (style === "semibold" || style === "medium") {
      const fallback = style === "semibold" ? "bold" : "normal";
      if (fonts.registeredStyles.has(`${family}:${fallback}`)) {
        doc.setFont(family, fallback);
        return;
      }
    }
    doc.setFont(family, "normal");
    return;
  }

  const builtinStyle =
    style === "bold" || style === "semibold" ? "bold" : style === "italic" ? "italic" : "normal";
  doc.setFont(family, builtinStyle);
}

function drawRichParagraph(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  runs: TaxhoaTextRun[];
  x: number;
  y: number;
  maxWidth: number;
  lineHeight: number;
  fontSize?: number;
  role?: "serif" | "sans";
  boldStyle?: "bold" | "semibold";
}): number {
  const {
    doc,
    fonts,
    runs,
    x,
    y,
    maxWidth,
    lineHeight,
    fontSize = 10.5,
    role = "sans",
    boldStyle = "semibold",
  } = params;
  doc.setFontSize(fontSize);

  const tokens: Array<{ word: string; bold: boolean }> = [];
  for (const run of runs) {
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (part.length > 0) {
        tokens.push({ word: part, bold: Boolean(run.bold) });
      }
    }
  }

  let cursorX = x;
  let cursorY = y;

  for (const token of tokens) {
    setRoleFont(doc, fonts, role, token.bold ? boldStyle : "normal");
    doc.setTextColor(token.bold ? 15 : 51, token.bold ? 23 : 65, token.bold ? 42 : 85);
    const w = doc.getTextWidth(token.word);
    if (token.word.trim().length > 0 && cursorX + w > x + maxWidth && cursorX > x) {
      cursorX = x;
      cursorY += lineHeight;
    }
    if (cursorX === x && token.word.trim().length === 0) {
      continue;
    }
    doc.text(token.word, cursorX, cursorY);
    cursorX += w;
  }

  return cursorY + lineHeight;
}

function drawTaxhoaHeaderAndFooter(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  taxhoa: TaxhoaSettingsDTO;
  headerDate: string;
  assets: PdfAssetMap;
  pageWidth: number;
  pageHeight: number;
  marginX: number;
}): number {
  const { doc, fonts, taxhoa, headerDate, assets, pageWidth, pageHeight, marginX } = params;

  // Top solid teal stripe
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, pageWidth, 4, "F");

  const logo = assets["/taxhoa/logo.svg"];
  if (logo) {
    const logoW = 122;
    const logoH = logoW * (logo.height / logo.width);
    doc.addImage(logo.dataUrl, logo.format, marginX, 34, logoW, logoH);
  } else {
    setRoleFont(doc, fonts, "serif", "bold");
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text(taxhoa.companyShort || "TaxHoa", marginX, 54);
  }

  setRoleFont(doc, fonts, "sans", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(taxhoa.brandTagline, marginX, 74);

  setRoleFont(doc, fonts, "sans", "semibold");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(`Date: ${headerDate}`, pageWidth - marginX, 56, { align: "right" });

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.75);
  doc.line(marginX, 88, pageWidth - marginX, 88);

  const footerY = pageHeight - 36;
  doc.line(marginX, footerY - 14, pageWidth - marginX, footerY - 14);
  setRoleFont(doc, fonts, "sans", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(taxhoa.orgAddress, marginX, footerY);
  setRoleFont(doc, fonts, "sans", "semibold");
  doc.setTextColor(15, 118, 110);
  doc.text(taxhoa.supportEmail, pageWidth - marginX, footerY, { align: "right" });

  return 112;
}

function drawSignatoryBlock(params: {
  doc: jsPDF;
  fonts: ResolvedTaxhoaFonts;
  taxhoa: TaxhoaSettingsDTO;
  assets: PdfAssetMap;
  x: number;
  y: number;
  dual: boolean;
  pageWidth: number;
  marginX: number;
}): void {
  const { doc, fonts, taxhoa, assets, x, y, dual, pageWidth, marginX } = params;
  const seal = assets["/taxhoa/seal.png"];
  const sign = assets["/taxhoa/sign.png"];
  const candidateSign = assets["/taxhoa/candidate-sign.png"];

  let imgX = x;
  if (seal) {
    const sealH = 54;
    const sealW = sealH * (seal.width / seal.height);
    doc.addImage(seal.dataUrl, seal.format, imgX, y, sealW, sealH);
    imgX += sealW + 10;
  }
  if (sign) {
    const signH = 42;
    const signW = signH * (sign.width / sign.height);
    doc.addImage(sign.dataUrl, sign.format, imgX, y + 6, signW, signH);
  }

  let textY = y + 68;
  setRoleFont(doc, fonts, "serif", "bold");
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(taxhoa.founderName, x, textY);
  textY += 13;
  setRoleFont(doc, fonts, "sans", "normal");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(taxhoa.founderTitle, x, textY);
  textY += 12;
  doc.text(taxhoa.company, x, textY);

  if (dual) {
    const rightX = pageWidth - marginX - 150;
    if (candidateSign) {
      const cSignH = 42;
      const cSignW = cSignH * (candidateSign.width / candidateSign.height);
      doc.addImage(candidateSign.dataUrl, candidateSign.format, rightX + 20, y + 8, cSignW, cSignH);
    }
    setRoleFont(doc, fonts, "sans", "medium");
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text("Signature of the Candidate", rightX, y + 68);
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
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const model = buildTaxhoaLetterDocument(letter, taxhoa);
  const { marginX } = model;
  const contentWidth = pageWidth - marginX * 2;

  doc.setProperties({
    title: `${letter.titlePrefix}${taxhoa.candidate.fullName}`,
    author: taxhoa.pdfAuthor,
    creator: taxhoa.pdfCreator,
    subject: letter.subject,
  });

  let y = drawTaxhoaHeaderAndFooter({
    doc,
    fonts,
    taxhoa,
    headerDate: model.headerDate,
    assets,
    pageWidth,
    pageHeight,
    marginX,
  });

  if (model.recipientLines) {
    doc.setFontSize(9.5);
    for (let i = 0; i < model.recipientLines.length; i++) {
      setRoleFont(doc, fonts, "sans", i === 1 ? "bold" : "normal");
      doc.setTextColor(i === 1 ? 15 : 51, i === 1 ? 23 : 65, i === 1 ? 42 : 85);
      doc.text(model.recipientLines[i], marginX, y);
      y += 13;
    }
    y += 12;
  }

  if (model.subjectBanner) {
    setRoleFont(doc, fonts, "serif", "bold");
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(model.subjectBanner.prefix, marginX, y);
    const subjW = doc.getTextWidth(model.subjectBanner.prefix);
    doc.setTextColor(15, 118, 110);
    doc.text(model.subjectBanner.highlight, marginX + subjW, y);
    y += 22;
  }

  if (model.headingTitle) {
    y += 14;
    setRoleFont(doc, fonts, "serif", "bold");
    doc.setFontSize(22);
    doc.setTextColor(15, 23, 42);
    doc.text(model.headingTitle, marginX, y);
    doc.setDrawColor(15, 118, 110);
    doc.setLineWidth(2);
    doc.line(marginX, y + 9, marginX + 52, y + 9);
    y += 40;
  }

  setRoleFont(doc, fonts, "serif", "semibold");
  doc.setFontSize(model.slug === "offer" ? 11.5 : 12.5);
  doc.setTextColor(15, 23, 42);
  doc.text(model.salutation, marginX, y);
  y += model.slug === "offer" ? 18 : 24;

  for (const block of model.blocks) {
    if (block.kind === "paragraph") {
      y = drawRichParagraph({
        doc,
        fonts,
        runs: block.runs,
        x: marginX,
        y,
        maxWidth: contentWidth,
        lineHeight: block.lineHeight,
        fontSize: block.fontSize,
        boldStyle: block.boldStyle ?? "semibold",
      });
      y += block.spaceAfter;
    } else {
      setRoleFont(doc, fonts, "sans", "bold");
      doc.setFontSize(block.fontSize);
      doc.setTextColor(15, 23, 42);
      doc.text(block.label, marginX, y);
      y += 14;
      setRoleFont(doc, fonts, "sans", "normal");
      doc.setTextColor(51, 65, 85);
      for (const item of block.items) {
        const wrapped = doc.splitTextToSize(`•  ${item}`, contentWidth - 14);
        doc.text(wrapped, marginX + 12, y);
        y += wrapped.length * block.lineHeight;
      }
      y += block.spaceAfter;
    }
  }

  setRoleFont(doc, fonts, "sans", "medium");
  doc.setFontSize(model.slug === "offer" ? 9.5 : 10.5);
  doc.setTextColor(51, 65, 85);
  doc.text(model.closing, marginX, y);

  drawSignatoryBlock({
    doc,
    fonts,
    taxhoa,
    assets,
    x: marginX,
    y: model.dualSignatory ? y + 18 : y + 20,
    dual: model.dualSignatory,
    pageWidth,
    marginX,
  });

  return doc;
}
