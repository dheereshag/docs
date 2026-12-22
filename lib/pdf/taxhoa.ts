import { jsPDF } from "jspdf";
import {
  drawTaxhoaHeaderAndFooter,
  drawTaxhoaRichParagraph,
  drawTaxhoaSignatoryBlock,
  drawTaxhoaSummaryTable,
  drawTaxhoaTextLine,
  registerTaxhoaFonts,
  setTaxhoaStyle,
  TAXHOA_ACCENT,
  TAXHOA_INK,
  TAXHOA_TEXT,
} from "./taxhoa-layout";
import {
  buildTaxhoaHikeLetterDocument,
  buildTaxhoaLetterDocument,
  TAXHOA_CONTENT_TOP,
  TAXHOA_LAYOUT as L,
  type TaxhoaLetterDocument,
} from "@/lib/taxhoa/letter-content";
import { parseTaxhoaDate, pickWorkingHoursCreationDate } from "@/lib/taxhoa/format";
import type { TaxhoaHikeDTO, TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import type { PdfAssetMap, PdfFontMap } from "./types";

function renderTaxhoaDocument(params: {
  model: TaxhoaLetterDocument;
  title: string;
  subject: string;
  metadataDateIso: string;
  taxhoa: TaxhoaSettingsDTO;
  assets: PdfAssetMap;
  fonts?: PdfFontMap;
  rng?: () => number;
}): jsPDF {
  const {
    model,
    title,
    subject,
    metadataDateIso,
    taxhoa,
    assets,
    fonts: customFonts,
    rng,
  } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
  const fonts = registerTaxhoaFonts(doc, customFonts);
  const { marginX, page, gap } = L;
  const contentWidth = page.width - marginX * 2;

  doc.setProperties({
    title,
    author: taxhoa.pdfAuthor,
    creator: taxhoa.pdfCreator,
    subject,
  });

  const parsedCreation = parseTaxhoaDate(model.headerDate) ?? new Date(metadataDateIso);
  doc.setCreationDate(pickWorkingHoursCreationDate(parsedCreation, rng));

  drawTaxhoaHeaderAndFooter({ doc, fonts, taxhoa, headerDate: model.headerDate, assets });

  let top = TAXHOA_CONTENT_TOP;

  if (model.recipientLines) {
    model.recipientLines.forEach((line, i) => {
      setTaxhoaStyle(
        doc,
        fonts,
        i === 1 ? "semibold" : "normal",
        L.body.fontSize,
        i === 1 ? TAXHOA_INK : TAXHOA_TEXT,
      );
      drawTaxhoaTextLine(doc, line, marginX, top, L.body.lineHeight);
      top += L.body.lineHeight;
    });
    top += gap.lg;
  }

  if (model.subjectBanner) {
    setTaxhoaStyle(doc, fonts, "semibold", L.subject.fontSize, TAXHOA_INK);
    drawTaxhoaTextLine(doc, model.subjectBanner.prefix, marginX, top, L.subject.lineHeight);
    const prefixW = doc.getTextWidth(model.subjectBanner.prefix);
    doc.setTextColor(TAXHOA_ACCENT[0], TAXHOA_ACCENT[1], TAXHOA_ACCENT[2]);
    drawTaxhoaTextLine(
      doc,
      model.subjectBanner.highlight,
      marginX + prefixW,
      top,
      L.subject.lineHeight,
    );
    top += L.subject.lineHeight + gap.lg;
  }

  if (model.headingTitle) {
    const { heading } = L;
    setTaxhoaStyle(doc, fonts, "bold", heading.fontSize, TAXHOA_INK);
    drawTaxhoaTextLine(doc, model.headingTitle, marginX, top, heading.lineHeight);
    top += heading.lineHeight + heading.ruleGap;
    doc.setFillColor(TAXHOA_ACCENT[0], TAXHOA_ACCENT[1], TAXHOA_ACCENT[2]);
    doc.rect(marginX, top, heading.ruleWidth, heading.ruleHeight, "F");
    top += heading.ruleHeight + gap.xl;
  }

  setTaxhoaStyle(doc, fonts, "semibold", L.salutation.fontSize, TAXHOA_INK);
  drawTaxhoaTextLine(doc, model.salutation, marginX, top, L.salutation.lineHeight);
  top += L.salutation.lineHeight + gap.md;

  for (const block of model.blocks) {
    if (block.kind === "paragraph") {
      top = drawTaxhoaRichParagraph({
        doc,
        fonts,
        runs: block.runs,
        x: marginX,
        top,
        maxWidth: contentWidth,
        fontSize: block.fontSize,
        lineHeight: block.lineHeight,
      });
    } else if (block.kind === "bullets") {
      setTaxhoaStyle(doc, fonts, "semibold", block.fontSize, TAXHOA_INK);
      drawTaxhoaTextLine(doc, block.label, marginX, top, block.lineHeight);
      top += block.lineHeight + gap.xs;
      setTaxhoaStyle(doc, fonts, "normal", block.fontSize, TAXHOA_TEXT);
      block.items.forEach((item, i) => {
        const textX = marginX + L.bulletIndent;
        drawTaxhoaTextLine(doc, "•", marginX + 4, top, block.lineHeight);
        const wrapped: string[] = doc.splitTextToSize(item, contentWidth - L.bulletIndent);
        for (const line of wrapped) {
          drawTaxhoaTextLine(doc, line, textX, top, block.lineHeight);
          top += block.lineHeight;
        }
        if (i < block.items.length - 1) top += gap.xs;
      });
    } else {
      top = drawTaxhoaSummaryTable({
        doc,
        fonts,
        columns: block.columns,
        rows: block.rows,
        footnote: block.footnote,
        x: marginX,
        top,
        maxWidth: contentWidth,
      });
    }
    top += block.spaceAfter;
  }

  setTaxhoaStyle(doc, fonts, "medium", L.body.fontSize, TAXHOA_TEXT);
  drawTaxhoaTextLine(doc, model.closing, marginX, top, L.body.lineHeight);
  top += L.body.lineHeight + L.signature.topGap;

  drawTaxhoaSignatoryBlock({ doc, fonts, taxhoa, assets, top });

  return doc;
}

export function buildTaxhoaPdf(params: {
  letter: TaxhoaLetterDTO;
  taxhoa: TaxhoaSettingsDTO;
  assets: PdfAssetMap;
  fonts?: PdfFontMap;
  rng?: () => number;
}): jsPDF {
  const { letter, taxhoa, assets, fonts, rng } = params;
  return renderTaxhoaDocument({
    model: buildTaxhoaLetterDocument(letter, taxhoa),
    title: `${letter.titlePrefix}${taxhoa.candidate.fullName}`,
    subject: letter.subject,
    metadataDateIso: letter.metadataDateIso,
    taxhoa,
    assets,
    fonts,
    rng,
  });
}

export function buildTaxhoaHikePdf(params: {
  hike: TaxhoaHikeDTO;
  taxhoa: TaxhoaSettingsDTO;
  assets: PdfAssetMap;
  fonts?: PdfFontMap;
  rng?: () => number;
}): jsPDF {
  const { hike, taxhoa, assets, fonts, rng } = params;
  return renderTaxhoaDocument({
    model: buildTaxhoaHikeLetterDocument(hike, taxhoa),
    title: `${hike.subject} - ${taxhoa.candidate.fullName}`,
    subject: `${hike.subject} (${hike.effectiveDate})`,
    metadataDateIso: hike.metadataDateIso,
    taxhoa,
    assets,
    fonts,
    rng,
  });
}
