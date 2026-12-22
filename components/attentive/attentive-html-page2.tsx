"use client";

import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import {
  AttentiveAcceptance,
  AttentiveSheet,
} from "@/components/attentive/attentive-html-primitives";

const ROMAN = ["I.", "II.", "III."] as const;

export function AttentiveHtmlPage2({ data }: { data: AttentiveSettingsDTO }): React.JSX.Element {
  const terms = [
    ...data.termsAndConditions,
    {
      label: "Probation Period \u2013",
      text: `You will be under Probation ${data.probationMonths} Months.`,
    },
  ];

  return (
    <AttentiveSheet data={data}>
      <div style={{ position: "absolute", left: "57.6pt", top: "73pt", width: "489.2pt" }}>
        <h2
          style={{
            margin: "0 0 2pt 0",
            textAlign: "center",
            fontSize: "12pt",
            fontWeight: 700,
            lineHeight: 1.2,
          }}
        >
          Annexure &ndash; 1
        </h2>

        <table
          style={{
            width: "489.2pt",
            borderCollapse: "collapse",
            fontSize: "9.2pt",
            border: "0.75pt solid #404040",
          }}
        >
          <colgroup>
            <col style={{ width: "301.9pt" }} />
            <col style={{ width: "89.2pt" }} />
            <col style={{ width: "98.1pt" }} />
          </colgroup>
          <tbody>
            {data.annexureRows.map((row) => {
              const isDark = row.variant === "header" || row.variant === "total";
              const isBold =
                row.variant === "header" ||
                row.variant === "total" ||
                row.variant === "section" ||
                row.variant === "subtotal";
              const dash =
                row.label === "Performance Variable" || row.label === "Total Compensation";

              const cellBase: React.CSSProperties = {
                border: "0.75pt solid #404040",
                padding: "1.4pt 4pt",
                height: "13.8pt",
                lineHeight: 1.15,
                fontWeight: isBold ? 700 : 400,
                backgroundColor: isDark ? data.headerSlateHex : "#ffffff",
                color: isDark ? "#ffffff" : "#000000",
                verticalAlign: "middle",
              };

              if (row.variant === "section") {
                return (
                  <tr key={row.label}>
                    <td colSpan={3} style={{ ...cellBase, textAlign: "center", fontSize: "9.5pt" }}>
                      {row.label}
                    </td>
                  </tr>
                );
              }

              return (
                <tr key={row.label}>
                  <td style={cellBase}>{row.label}</td>
                  <td style={{ ...cellBase, textAlign: "right" }}>
                    {row.variant === "header"
                      ? "Annual (INR)"
                      : row.annual === null
                        ? dash
                          ? "-"
                          : ""
                        : Math.round(row.annual)}
                  </td>
                  <td style={{ ...cellBase, textAlign: "right" }}>
                    {row.variant === "header"
                      ? "Monthly (INR)"
                      : row.monthly === null
                        ? dash
                          ? "-"
                          : ""
                        : Math.round(row.monthly)}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td
                colSpan={3}
                style={{
                  border: "0.75pt solid #404040",
                  padding: "1.8pt 4pt",
                  fontWeight: 700,
                  fontSize: "9.2pt",
                }}
              >
                Note:
              </td>
            </tr>
            <tr>
              <td
                colSpan={3}
                style={{
                  border: "0.75pt solid #404040",
                  padding: "4pt 8pt 6pt 8pt",
                  fontSize: "7.5pt",
                  lineHeight: 1.38,
                }}
              >
                <ol style={{ margin: 0, paddingLeft: "14pt", listStyleType: "decimal" }}>
                  <li>{data.noteItems[0]}</li>
                  <li>{data.noteItems[1]}</li>
                  <li>
                    <strong style={{ fontWeight: 700 }}>Flexi Benefits Wallets *:</strong>
                    {data.noteItems[2]?.slice("Flexi Benefits Wallets *:".length)}
                    <div style={{ paddingLeft: "18pt", marginTop: "1pt" }}>
                      {data.flexiNoteSubItems.map((sub, i) => (
                        <div key={sub} style={{ display: "flex", gap: "12pt" }}>
                          <span style={{ width: "14pt" }}>{ROMAN[i]}</span>
                          <span>{sub}</span>
                        </div>
                      ))}
                    </div>
                  </li>
                </ol>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Terms and Conditions */}
      <div
        style={{
          position: "absolute",
          left: "72.7pt",
          top: "438pt",
          width: "456pt",
          fontSize: "8.8pt",
          lineHeight: 1.29,
        }}
      >
        <p style={{ margin: "0 0 12pt 0", fontSize: "9.5pt", fontWeight: 700 }}>
          <span style={{ textDecoration: "underline", textUnderlineOffset: "1.8pt" }}>
            Terms and Conditions
          </span>
        </p>

        <ol style={{ margin: 0, paddingLeft: "26pt", listStyleType: "decimal" }}>
          {terms.map((term, i) => (
            <li key={i} style={{ marginBottom: "1.5pt", paddingLeft: "4pt" }}>
              {term.label ? <strong style={{ fontWeight: 700 }}>{term.label} </strong> : null}
              <span>{term.text}</span>
            </li>
          ))}
        </ol>
      </div>

      <AttentiveAcceptance topPt={695} sigLeftPt={299} />
    </AttentiveSheet>
  );
}
