import { jsPDF } from "jspdf";
import { parseTaxhoaDate, pickWorkingHoursCreationDate } from "@/lib/taxhoa/format";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import { drawAttentivePage1 } from "./attentive-page1";
import { drawAttentivePage2 } from "./attentive-page2";
import type { PdfAssetMap } from "./types";

export function buildAttentivePdf(params: {
  data: AttentiveSettingsDTO;
  assets: PdfAssetMap;
  rng?: () => number;
}): jsPDF {
  const { data, assets, rng } = params;
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });

  doc.setProperties({
    title: `Attentive Employment Offer - ${data.candidate.fullName}`,
    author: data.pdfAuthor,
    creator: data.pdfCreator,
    subject: data.pdfSubject,
  });

  const parsedCreation = parseTaxhoaDate(data.offerDate) ?? new Date();
  doc.setCreationDate(pickWorkingHoursCreationDate(parsedCreation, rng));

  drawAttentivePage1({ doc, data, assets });
  doc.addPage("a4", "portrait");
  drawAttentivePage2({ doc, data, assets });

  return doc;
}
