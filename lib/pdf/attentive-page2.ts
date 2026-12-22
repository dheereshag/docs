import type { jsPDF } from "jspdf";
import { ATTENTIVE_FIXED } from "@/lib/attentive/constants";
import { ATTENTIVE_LAYOUT as L } from "@/lib/attentive/letter-content";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import {
  ATTENTIVE_BLACK,
  ATTENTIVE_BORDER,
  ATTENTIVE_TEXT,
  ATTENTIVE_WHITE,
  drawAttentiveAcceptanceBlock,
  drawAttentiveLogoAndFooter,
} from "./attentive-primitives";
import type { PdfAssetMap } from "./types";

function formatCellValue(value: number | null, dashForNull: boolean): string {
  if (value === null) return dashForNull ? "-" : "";
  return String(Math.round(value));
}

export function drawAttentivePage2(params: {
  doc: jsPDF;
  data: AttentiveSettingsDTO;
  assets: PdfAssetMap;
}): void {
  const { doc, data, assets } = params;
  const { tableLeft, tableRight, col1Width, col2Width, col3Width, rowHeight, textLeft } = L.p2;
  const tableWidth = tableRight - tableLeft;
  const col2Left = tableLeft + col1Width;
  const col3Left = col2Left + col2Width;

  drawAttentiveLogoAndFooter({ doc, data, assets });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...ATTENTIVE_BLACK);
  doc.text("Annexure \u2013 1", L.page.width / 2, 83, { align: "center" });

  let y = 89.5;
  doc.setDrawColor(...ATTENTIVE_BORDER);
  doc.setLineWidth(0.6);

  for (const row of data.annexureRows) {
    const isDark = row.variant === "header" || row.variant === "total";
    const isBold =
      row.variant === "header" ||
      row.variant === "total" ||
      row.variant === "section" ||
      row.variant === "subtotal";

    if (isDark) {
      doc.setFillColor(...ATTENTIVE_FIXED.headerSlateRgb);
      doc.rect(tableLeft, y, tableWidth, rowHeight, "FD");
      doc.setTextColor(...ATTENTIVE_WHITE);
    } else {
      doc.rect(tableLeft, y, tableWidth, rowHeight, "S");
      doc.setTextColor(...ATTENTIVE_BLACK);
    }

    doc.setFont("helvetica", isBold ? "bold" : "normal");
    doc.setFontSize(row.variant === "header" || row.variant === "section" ? 9.5 : 9);

    if (row.variant === "section") {
      doc.text(row.label, tableLeft + tableWidth / 2, y + rowHeight / 2, {
        align: "center",
        baseline: "middle",
      });
    } else {
      doc.line(col2Left, y, col2Left, y + rowHeight);
      doc.line(col3Left, y, col3Left, y + rowHeight);
      doc.text(row.label, tableLeft + 4, y + rowHeight / 2, { baseline: "middle" });
      if (row.variant === "header") {
        doc.text("Annual (INR)", col2Left + col2Width - 4, y + rowHeight / 2, {
          align: "right",
          baseline: "middle",
        });
        doc.text("Monthly (INR)", col3Left + col3Width - 4, y + rowHeight / 2, {
          align: "right",
          baseline: "middle",
        });
      } else {
        const dash = row.label === "Performance Variable" || row.label === "Total Compensation";
        doc.text(formatCellValue(row.annual, dash), col2Left + col2Width - 4, y + rowHeight / 2, {
          align: "right",
          baseline: "middle",
        });
        doc.text(formatCellValue(row.monthly, dash), col3Left + col3Width - 4, y + rowHeight / 2, {
          align: "right",
          baseline: "middle",
        });
      }
    }
    y += rowHeight;
  }

  // Note header + box
  const noteHeaderH = 14;
  doc.setDrawColor(...ATTENTIVE_BORDER);
  doc.rect(tableLeft, y, tableWidth, noteHeaderH, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...ATTENTIVE_BLACK);
  doc.text("Note:", tableLeft + 4, y + noteHeaderH / 2, { baseline: "middle" });
  y += noteHeaderH;

  const noteBoxH = 66;
  doc.rect(tableLeft, y, tableWidth, noteBoxH, "S");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  doc.setTextColor(...ATTENTIVE_TEXT);
  let ny = y + 10;
  data.noteItems.forEach((item, idx) => {
    doc.text(`${idx + 1}.`, tableLeft + 6, ny);
    doc.setFont("helvetica", idx === 2 ? "bold" : "normal");
    if (idx === 2) {
      const lead = "Flexi Benefits Wallets *:";
      doc.text(lead, tableLeft + 21, ny);
      const lw = doc.getTextWidth(lead);
      doc.setFont("helvetica", "normal");
      doc.text(item.slice(lead.length), tableLeft + 21 + lw, ny);
    } else {
      doc.text(item, tableLeft + 21, ny);
    }
    ny += 10.5;
  });
  const romans = ["I.", "II.", "III."];
  data.flexiNoteSubItems.forEach((sub, idx) => {
    doc.text(romans[idx] ?? "", tableLeft + 44, ny);
    doc.text(sub, tableLeft + 64, ny);
    ny += 10.2;
  });
  y += noteBoxH + 22;

  // Terms and Conditions
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...ATTENTIVE_BLACK);
  doc.text("Terms and Conditions", textLeft, y);
  doc.setDrawColor(...ATTENTIVE_BLACK);
  doc.setLineWidth(0.75);
  doc.line(textLeft, y + 1.8, textLeft + doc.getTextWidth("Terms and Conditions"), y + 1.8);
  y += 22;

  const numX = textLeft + 16;
  const termX = textLeft + 32;
  const termW = tableRight - termX - 18;
  doc.setFontSize(8.8);

  const terms = [
    ...data.termsAndConditions,
    {
      label: "Probation Period \u2013",
      text: `You will be under Probation ${data.probationMonths} Months.`,
    },
  ];

  terms.forEach((term, idx) => {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...ATTENTIVE_TEXT);
    doc.text(`${idx + 1}.`, numX, y);
    const full = term.label ? `${term.label} ${term.text}` : term.text;
    const lines: string[] = doc.splitTextToSize(full, termW);
    lines.forEach((line, lIdx) => {
      if (lIdx === 0 && term.label && line.startsWith(term.label)) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(...ATTENTIVE_BLACK);
        doc.text(term.label, termX, y);
        const lw = doc.getTextWidth(term.label);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...ATTENTIVE_TEXT);
        doc.text(line.slice(term.label.length), termX + lw, y);
      } else {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...ATTENTIVE_TEXT);
        doc.text(line, termX, y);
      }
      y += 11.4;
    });
    y += 1.8;
  });

  // Ensure acceptance block fits comfortably above gold footer rule
  const acceptY = Math.min(Math.max(y + 18, 675), 695);
  drawAttentiveAcceptanceBlock({ doc, x: textLeft, y: acceptY, sigX: textLeft + 299 });
}
