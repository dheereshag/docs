import type { jsPDF } from "jspdf";
import {
  IDFC_ABBREVIATIONS,
  IDFC_CONTACT_RUNS,
  IDFC_GRIEVANCE_ESCALATION_RUNS,
  IDFC_GRIEVANCE_PRIMARY_RUNS,
  IDFC_IMPORTANT_MESSAGES,
  IDFC_SAFETY_TIPS,
} from "./constants";
import { drawIdfcRichParagraph, type IdfcTextRun } from "./rich-text";

export function drawIdfcFinalInfoPage(params: {
  doc: jsPDF;
  marginX: number;
  contentWidth: number;
}): void {
  const { doc, marginX, contentWidth } = params;
  const bulletX = marginX + 10.5;
  const textX = marginX + 15;
  let y = 32;

  const drawBulletSection = (
    heading: string,
    bullets: IdfcTextRun[][],
    sectionGap: number,
  ): void => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(heading, marginX, y);
    y += 16;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    for (const runs of bullets) {
      doc.setTextColor(0, 0, 0);
      doc.text("\u2022", bulletX, y);
      y = drawIdfcRichParagraph({
        doc,
        runs,
        x: textX,
        startY: y,
        maxWidth: contentWidth - 20,
        lineHeight: 12,
        fontSize: 9,
      });
    }
    y += sectionGap;
  };

  drawBulletSection("IMPORTANT MESSAGE", IDFC_IMPORTANT_MESSAGES, 5);
  drawBulletSection("IMPORTANT SAFETY TIPS", IDFC_SAFETY_TIPS, 3);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text("CONTACT US :", marginX, y);
  y += 16;
  y = drawIdfcRichParagraph({
    doc,
    runs: IDFC_CONTACT_RUNS,
    x: bulletX,
    startY: y,
    maxWidth: contentWidth - 10,
    lineHeight: 12,
    fontSize: 9,
  });
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text("GRIEVANCE REDRESSAL :", marginX, y);
  y += 16;
  y = drawIdfcRichParagraph({
    doc,
    runs: IDFC_GRIEVANCE_PRIMARY_RUNS,
    x: bulletX,
    startY: y,
    maxWidth: contentWidth - 10,
    lineHeight: 12,
    fontSize: 9,
  });
  y += 6;
  y = drawIdfcRichParagraph({
    doc,
    runs: IDFC_GRIEVANCE_ESCALATION_RUNS,
    x: bulletX,
    startY: y,
    maxWidth: contentWidth - 10,
    lineHeight: 12,
    fontSize: 9,
  });
  y += 7;

  const headingY = Math.max(y, 446);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text("COMMONLY USED ABBREVIATIONS", marginX, headingY);

  let tableY = Math.max(headingY + 12, 458);
  const tableX = marginX + 10;
  const col1W = 100;
  const col2W = 360;
  const rowH = 11.0;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.0);
  doc.setFontSize(8);

  for (const [code, meaning] of IDFC_ABBREVIATIONS) {
    doc.rect(tableX, tableY, col1W, rowH);
    doc.rect(tableX + col1W, tableY, col2W, rowH);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    doc.text(code, tableX + 10, tableY + 8.0);
    doc.text(meaning, tableX + col1W + 10, tableY + 8.0);
    tableY += rowH;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(
    "------- End of the statement -------",
    doc.internal.pageSize.getWidth() / 2,
    tableY + 20,
    {
      align: "center",
    },
  );
}
