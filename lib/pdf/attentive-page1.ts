import type { jsPDF } from "jspdf";
import {
  ATTENTIVE_LAYOUT as L,
  buildAttentiveBonusRuns,
  buildAttentiveFixedCtcRuns,
  buildAttentiveIntroRuns,
  formatAttentiveCandidateAddressLines,
  formatAttentiveDocumentBullets,
} from "@/lib/attentive/letter-content";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import {
  ATTENTIVE_BLACK,
  ATTENTIVE_TEXT,
  drawAttentiveAcceptanceBlock,
  drawAttentiveLogoAndFooter,
  drawAttentiveRichParagraph,
} from "./attentive-primitives";
import type { PdfAssetMap } from "./types";

export function drawAttentivePage1(params: {
  doc: jsPDF;
  data: AttentiveSettingsDTO;
  assets: PdfAssetMap;
}): void {
  const { doc, data, assets } = params;
  const { left, right, maxWidth } = L.p1;

  drawAttentiveLogoAndFooter({ doc, data, assets });

  let y = 110;
  doc.setTextColor(...ATTENTIVE_BLACK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(`Date: ${data.offerDateFormatted}`, left, y);
  doc.text(`Reference No- ${data.referenceNo}`, right, y, { align: "right" });

  y += 28;
  doc.setFont("helvetica", "bold");
  doc.text("Name:", left, y);
  doc.text(data.candidate.fullName, left + 42, y);

  y += 14;
  doc.text("Address:", left, y);
  const addressLines = formatAttentiveCandidateAddressLines(data.candidate);
  addressLines.forEach((line, idx) => {
    doc.text(line, left + 42, y + idx * 13);
  });
  y += Math.max(1, addressLines.length) * 13 + 14;

  const subjectText = "Sub: Employment Offer";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(subjectText, left, y);
  doc.setDrawColor(...ATTENTIVE_BLACK);
  doc.setLineWidth(0.75);
  doc.line(left, y + 1.8, left + doc.getTextWidth(subjectText), y + 1.8);

  y += 25;
  y = drawAttentiveRichParagraph({
    doc,
    runs: buildAttentiveIntroRuns(data),
    x: left,
    y,
    maxWidth,
  });
  y += 10;
  y = drawAttentiveRichParagraph({
    doc,
    runs: buildAttentiveFixedCtcRuns(data),
    x: left,
    y,
    maxWidth,
  });
  y += 10;
  y = drawAttentiveRichParagraph({
    doc,
    runs: buildAttentiveBonusRuns(data),
    x: left,
    y,
    maxWidth,
  });

  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...ATTENTIVE_TEXT);
  doc.text("Kindly submit the below documents at the time of your joining:", left, y);

  y += 18;
  const bulletX = left + 18;
  const bulletTextX = left + 31;
  const bulletMaxWidth = right - bulletTextX;
  for (const runs of formatAttentiveDocumentBullets()) {
    doc.setFillColor(...ATTENTIVE_BLACK);
    doc.circle(bulletX, y - 2.6, 1.8, "F");
    y = drawAttentiveRichParagraph({
      doc,
      runs,
      x: bulletTextX,
      y,
      maxWidth: bulletMaxWidth,
      fontSize: 9.5,
      lineHeight: 13,
    });
  }

  y += 12;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...ATTENTIVE_TEXT);
  doc.text(
    "Kindly share your acceptance on offer in 24hours from the time of receiving the same.",
    left,
    y,
  );

  y += 22;
  doc.text("Warm Regards;", left, y);
  y += 8;

  const signSeal = assets["/attentive/signplusseal.jpg"];
  if (signSeal) {
    doc.addImage(
      signSeal.dataUrl,
      signSeal.format,
      L.signSeal.x,
      y,
      L.signSeal.width,
      L.signSeal.height,
    );
  }
  y += L.signSeal.height + 12;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...ATTENTIVE_BLACK);
  doc.text(data.signatoryName, left, y);
  doc.text(data.signatoryTitle, left, y + 13);

  drawAttentiveAcceptanceBlock({ doc, x: left, y: y + 68, sigX: left + 216 });
}
