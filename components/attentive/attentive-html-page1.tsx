"use client";

import {
  buildAttentiveBonusRuns,
  buildAttentiveFixedCtcRuns,
  buildAttentiveIntroRuns,
  formatAttentiveCandidateAddressLines,
  formatAttentiveDocumentBullets,
} from "@/lib/attentive/letter-content";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";
import {
  AttentiveAcceptance,
  AttentiveRichRuns,
  AttentiveSheet,
} from "@/components/attentive/attentive-html-primitives";

export function AttentiveHtmlPage1({ data }: { data: AttentiveSettingsDTO }): React.JSX.Element {
  const addressLines = formatAttentiveCandidateAddressLines(data.candidate);
  const bullets = formatAttentiveDocumentBullets();

  return (
    <AttentiveSheet data={data}>
      <div
        style={{
          position: "absolute",
          left: "72.7pt",
          top: "102.5pt",
          width: "442.9pt",
          fontSize: "9.8pt",
          lineHeight: 1.34,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontWeight: 700,
            marginBottom: "18pt",
          }}
        >
          <span>Date: {data.offerDateFormatted}</span>
          <span>Reference No- {data.referenceNo}</span>
        </div>

        <div style={{ fontWeight: 700, marginBottom: "18pt", lineHeight: 1.32 }}>
          <div style={{ display: "flex" }}>
            <span style={{ width: "44pt", flexShrink: 0 }}>Name:</span>
            <span>{data.candidate.fullName}</span>
          </div>
          <div style={{ display: "flex" }}>
            <span style={{ width: "44pt", flexShrink: 0 }}>Address:</span>
            <div>
              {addressLines.map((line, i) => (
                <div key={`${i}-${line.slice(0, 10)}`}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        <p style={{ margin: "0 0 18pt 0", fontWeight: 700 }}>
          <span style={{ textDecoration: "underline", textUnderlineOffset: "1.8pt" }}>
            Sub: Employment Offer
          </span>
        </p>

        <p style={{ margin: "0 0 14pt 0" }}>
          <AttentiveRichRuns runs={buildAttentiveIntroRuns(data)} />
        </p>

        <p style={{ margin: "0 0 14pt 0" }}>
          <AttentiveRichRuns runs={buildAttentiveFixedCtcRuns(data)} />
        </p>

        <p style={{ margin: "0 0 14pt 0" }}>
          <AttentiveRichRuns runs={buildAttentiveBonusRuns(data)} />
        </p>

        <p style={{ margin: "0 0 12pt 0" }}>
          Kindly submit the below documents at the time of your joining:
        </p>

        <ul
          style={{
            margin: "0 0 16pt 0",
            paddingLeft: "30pt",
            listStyleType: "disc",
            lineHeight: 1.32,
          }}
        >
          {bullets.map((runs, idx) => (
            <li key={idx} style={{ marginBottom: "1.5pt", paddingLeft: "4pt" }}>
              <AttentiveRichRuns runs={runs} />
            </li>
          ))}
        </ul>

        <p style={{ margin: "0 0 16pt 0" }}>
          Kindly share your acceptance on offer in 24hours from the time of receiving the same.
        </p>

        <p style={{ margin: "0 0 6pt 0" }}>Warm Regards;</p>

        <img
          src="/attentive/signplusseal.jpg"
          alt="Authorized Signature and Seal"
          style={{
            width: "80pt",
            height: "49pt",
            objectFit: "contain",
            display: "block",
            marginBottom: "6pt",
          }}
        />

        <div style={{ fontWeight: 700, lineHeight: 1.28 }}>
          <div>{data.signatoryName}</div>
          <div>{data.signatoryTitle}</div>
        </div>
      </div>

      <AttentiveAcceptance topPt={655} sigLeftPt={215} />
    </AttentiveSheet>
  );
}
