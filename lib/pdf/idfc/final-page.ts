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
  const bulletX = marginX + 9;
  const textX = marginX + 18;
  let y = 32;

  const drawBulletSection = (heading: string, bullets: IdfcTextRun[][]): void => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(0, 0, 0);
    doc.text(heading, marginX, y);
    y += 15;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    for (const runs of bullets) {
      doc.setTextColor(0, 0, 0);
      doc.text("\u2022", bulletX, y);
      y = drawIdfcRichParagraph({
        doc,
        runs,
        x: textX,
        startY: y,
        maxWidth: contentWidth - 20,
        lineHeight: 11.4,
        fontSize: 8.8,
      });
      y += 1.5;
    }
    y += 7;
  };

  drawBulletSection("IMPORTANT MESSAGE", IDFC_IMPORTANT_MESSAGES);
  drawBulletSection("IMPORTANT SAFETY TIPS", IDFC_SAFETY_TIPS);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("CONTACT US :", marginX, y);
  y += 14;
  y = drawIdfcRichParagraph({
    doc,
    runs: IDFC_CONTACT_RUNS,
    x: bulletX,
    startY: y,
    maxWidth: contentWidth - 12,
    lineHeight: 11.4,
    fontSize: 8.8,
  });
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("GRIEVANCE REDRESSAL :", marginX, y);
  y += 14;
  y = drawIdfcRichParagraph({
    doc,
    runs: IDFC_GRIEVANCE_PRIMARY_RUNS,
    x: bulletX,
    startY: y,
    maxWidth: contentWidth - 12,
    lineHeight: 11.4,
    fontSize: 8.8,
  });
  y += 3;
  y = drawIdfcRichParagraph({
    doc,
    runs: IDFC_GRIEVANCE_ESCALATION_RUNS,
    x: marginX,
    startY: y,
    maxWidth: contentWidth - 4,
    lineHeight: 11.4,
    fontSize: 8.8,
  });
  y += 8;

  const headingY = Math.max(y, 446);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("COMMONLY USED ABBREVIATIONS", marginX, headingY);

  let tableY = Math.max(headingY + 11.4, 457.4);
  const tableX = marginX + 9;
  const col1W = 100;
  const col2W = 360;
  const rowH = 11.0;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.7);
  doc.setFontSize(8.2);

  for (const [code, meaning] of IDFC_ABBREVIATIONS) {
    doc.rect(tableX, tableY, col1W, rowH);
    doc.rect(tableX + col1W, tableY, col2W, rowH);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    doc.text(code, tableX + 4, tableY + 8.2);
    doc.text(meaning, tableX + col1W + 4, tableY + 8.2);
    tableY += rowH;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text(
    "------- End of the statement -------",
    doc.internal.pageSize.getWidth() / 2,
    tableY + 19.6,
    {
      align: "center",
    },
  );
}
