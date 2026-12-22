"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft01Icon, EyeIcon, PrinterIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AttentiveHtmlPage1 } from "@/components/attentive/attentive-html-page1";
import { AttentiveHtmlPage2 } from "@/components/attentive/attentive-html-page2";
import { Button } from "@/components/ui/button";
import type { AttentiveSettingsDTO } from "@/lib/types/attentive";

export function AttentiveHtmlPreview({ data }: { data: AttentiveSettingsDTO }): React.JSX.Element {
  const [compareMode, setCompareMode] = useState(false);

  return (
    <div className="min-h-screen bg-muted/40 py-4 print:bg-white print:p-0">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 0; }
          body { background: #ffffff !important; }
          .attentive-page { page-break-after: always; break-after: page; }
          .attentive-page:last-child { page-break-after: auto; break-after: auto; }
        }
      `}</style>

      <div className="mx-auto mb-4 flex max-w-[1220pt] flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 shadow-xs print:hidden">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/attentive" />}
            nativeButton={false}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-start" />
            <span>Back to Attentive Studio</span>
          </Button>
          <span className="text-xs text-muted-foreground">
            {data.candidate.fullName} &bull; Ref {data.referenceNo} &bull; A4 HTML Parity View
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant={compareMode ? "secondary" : "outline"}
            size="sm"
            onClick={() => setCompareMode((v) => !v)}
          >
            <HugeiconsIcon icon={EyeIcon} data-icon="inline-start" />
            <span>{compareMode ? "Hide Originals" : "Compare with Originals"}</span>
          </Button>
          <Button type="button" size="sm" onClick={() => window.print()}>
            <HugeiconsIcon icon={PrinterIcon} data-icon="inline-start" />
            <span>Print / Save PDF</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col items-center gap-8 overflow-x-auto pb-8 print:block print:gap-0 print:pb-0">
        {compareMode ? (
          <>
            <div className="flex flex-wrap items-start justify-center gap-4">
              <AttentiveHtmlPage1 data={data} />
              <img
                src="/api/attentive-ref/page1.jpg"
                alt="Original Page 1"
                style={{ width: "595pt", height: "842pt" }}
                className="border bg-white shadow-lg"
              />
            </div>
            <div className="flex flex-wrap items-start justify-center gap-4">
              <AttentiveHtmlPage2 data={data} />
              <img
                src="/api/attentive-ref/page2.jpg"
                alt="Original Page 2"
                style={{ width: "595pt", height: "842pt" }}
                className="border bg-white shadow-lg"
              />
            </div>
          </>
        ) : (
          <>
            <AttentiveHtmlPage1 data={data} />
            <AttentiveHtmlPage2 data={data} />
          </>
        )}
      </div>
    </div>
  );
}
