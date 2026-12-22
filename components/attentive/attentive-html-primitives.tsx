"use client";

import type { AttentiveRun } from "@/lib/attentive/letter-content";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";

export const ATTENTIVE_FONT_STACK = 'Calibri, "Carlito", "Liberation Sans", Arial, sans-serif';

export function AttentiveRichRuns({ runs }: { runs: AttentiveRun[] }): React.JSX.Element {
  return (
    <>
      {runs.map((run, idx) => {
        const key = `${idx}-${run.text.slice(0, 12)}`;
        if (run.sup && run.bold) {
          return (
            <strong key={key} className="font-bold">
              <sup className="text-[65%] leading-none">{run.text}</sup>
            </strong>
          );
        }
        if (run.sup) {
          return (
            <sup key={key} className="text-[65%] leading-none">
              {run.text}
            </sup>
          );
        }
        if (run.bold) {
          return (
            <strong key={key} className="font-bold">
              {run.text}
            </strong>
          );
        }
        return <span key={key}>{run.text}</span>;
      })}
    </>
  );
}

export function AttentiveSheet({
  data,
  children,
}: {
  data: AttentiveSettingsDTO;
  children: React.ReactNode;
}): React.JSX.Element {
  const line2 = data.companyAddressLine2;
  const phoneIdx = line2.indexOf("Phone :");
  const addressPrefix = phoneIdx > 0 ? line2.slice(0, phoneIdx) : line2;
  const phoneEmailPart = phoneIdx > 0 ? line2.slice(phoneIdx) : "";

  return (
    <section
      className="attentive-page relative mx-auto overflow-hidden bg-white text-black shadow-lg print:m-0 print:shadow-none"
      style={{
        width: "595pt",
        height: "842pt",
        fontFamily: ATTENTIVE_FONT_STACK,
        color: "#000000",
      }}
    >
      {/* Top-right brand logo */}
      <img
        src="/attentive/logo.png"
        alt="Attentive"
        style={{
          position: "absolute",
          left: "510.6pt",
          top: "31pt",
          width: "40.3pt",
          height: "41pt",
          objectFit: "contain",
        }}
      />

      {children}

      {/* Gold/amber footer rule + centered company info */}
      <div
        style={{
          position: "absolute",
          left: "36.5pt",
          top: "775.3pt",
          width: "520.6pt",
          height: "1.9pt",
          backgroundColor: data.footerGoldHex,
        }}
      />
      <footer
        style={{
          position: "absolute",
          left: "36.5pt",
          right: "37.9pt",
          top: "782pt",
          textAlign: "center",
          lineHeight: 1.25,
        }}
      >
        <p style={{ fontSize: "10.5pt", fontWeight: 700, margin: 0 }}>{data.companyName}</p>
        <p style={{ fontSize: "8.8pt", margin: "2pt 0 0 0" }}>{data.companyAddressLine1}</p>
        <p style={{ fontSize: "8.8pt", margin: "1pt 0 0 0" }}>
          <span>{addressPrefix}</span>
          {phoneEmailPart ? <strong style={{ fontWeight: 700 }}>{phoneEmailPart}</strong> : null}
        </p>
      </footer>
    </section>
  );
}

export function AttentiveAcceptance({
  topPt,
  sigLeftPt,
}: {
  topPt: number;
  sigLeftPt: number;
}): React.JSX.Element {
  return (
    <div
      style={{
        position: "absolute",
        left: "72.7pt",
        top: `${topPt}pt`,
        width: "442.9pt",
        fontSize: "9.8pt",
        lineHeight: 1.35,
      }}
    >
      <p style={{ margin: 0 }}>
        I agree to accept the employment on the terms and conditions mentioned in the letter
      </p>
      <div style={{ marginTop: "18pt", position: "relative", height: "42pt" }}>
        <span style={{ position: "absolute", left: 0, top: 0 }}>Name:</span>
        <span style={{ position: "absolute", left: `${sigLeftPt}pt`, top: 0 }}>Signature:</span>
        <span style={{ position: "absolute", left: 0, top: "24pt" }}>Place:</span>
        <span style={{ position: "absolute", left: `${sigLeftPt}pt`, top: "24pt" }}>Date:</span>
      </div>
    </div>
  );
}
