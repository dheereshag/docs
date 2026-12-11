"use client";

import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PrinterIcon, SearchAddIcon, SearchMinusIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { TaxhoaLetterTab, TaxhoaPreviewZoom } from "@/lib/stores/taxhoa-ui-store";
import {
  buildTaxhoaLetterDocument,
  TAXHOA_CONTENT_TOP,
  TAXHOA_LAYOUT as L,
} from "@/lib/taxhoa/letter-content";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import { cn } from "@/lib/utils";

const ZOOM_STEPS: readonly TaxhoaPreviewZoom[] = ["fit", 0.75, 0.9, 1, 1.25];
const NUMERIC_ZOOM_STEPS: readonly Exclude<TaxhoaPreviewZoom, "fit">[] = [0.75, 0.9, 1, 1.25];
const A4_WIDTH_PX = L.page.width;
const A4_HEIGHT_PX = L.page.height;
const { header: H, footer: F, signature: S, gap } = L;

const LETTER_TABS: readonly { slug: TaxhoaLetterTab; label: string }[] = [
  { slug: "offer", label: "Offer Letter" },
  { slug: "experience", label: "Experience Letter" },
  { slug: "relieving", label: "Relieving Letter" },
];

export const TaxhoaLetterPreview = memo(function TaxhoaLetterPreview({
  activeTab,
  previewZoom,
  onSelectTab,
  onChangeZoom,
  activeLetter,
  liveTaxhoa,
  safeFileName,
}: {
  activeTab: TaxhoaLetterTab;
  previewZoom: TaxhoaPreviewZoom;
  onSelectTab: (tab: TaxhoaLetterTab) => void;
  onChangeZoom: (zoom: TaxhoaPreviewZoom) => void;
  activeLetter: TaxhoaLetterDTO | undefined;
  liveTaxhoa: TaxhoaSettingsDTO;
  safeFileName: string;
}): React.JSX.Element {
  // The fit-mode page box is sized purely by CSS (width + aspect-ratio), so measuring it
  // to compute the scale never moves surrounding layout. The page stays hidden until measured.
  const pageBoxRef = useRef<HTMLDivElement | null>(null);
  const [boxWidth, setBoxWidth] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = pageBoxRef.current;
    if (!el || previewZoom !== "fit") return;
    setBoxWidth(el.clientWidth);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setBoxWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [previewZoom]);

  const fitScale = boxWidth === null ? null : Math.min(1, boxWidth / A4_WIDTH_PX);
  const effectiveScale = previewZoom === "fit" ? (fitScale ?? 1) : previewZoom;
  const zoomPercentLabel = `${Math.round(effectiveScale * 100)}%`;

  function handleStepZoom(direction: "in" | "out"): void {
    const current = effectiveScale;
    if (direction === "in") {
      const next = NUMERIC_ZOOM_STEPS.find((z) => z > current + 0.02);
      onChangeZoom(next ?? 1.25);
    } else {
      const reversed = [...NUMERIC_ZOOM_STEPS].reverse();
      const prev = reversed.find((z) => z < current - 0.02);
      onChangeZoom(prev ?? 0.75);
    }
  }

  const model = useMemo(
    () => (activeLetter ? buildTaxhoaLetterDocument(activeLetter, liveTaxhoa) : null),
    [activeLetter, liveTaxhoa],
  );

  return (
    <Card className="lg:sticky lg:top-20 lg:col-span-7">
      <CardHeader className="border-b">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-full overflow-x-auto pb-0.5 sm:pb-0">
            <Tabs value={activeTab} onValueChange={(val) => onSelectTab(val as TaxhoaLetterTab)}>
              <TabsList>
                {LETTER_TABS.map((tab) => (
                  <TabsTrigger key={tab.slug} value={tab.slug}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border bg-background p-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Zoom out preview"
                onClick={() => handleStepZoom("out")}
                disabled={effectiveScale <= 0.75 && previewZoom !== "fit"}
              >
                <HugeiconsIcon icon={SearchMinusIcon} />
              </Button>

              <ToggleGroup
                spacing={1}
                size="sm"
                value={[String(previewZoom)]}
                onValueChange={(values) => {
                  const next = values[0];
                  if (!next) return;
                  onChangeZoom(next === "fit" ? "fit" : (Number(next) as TaxhoaPreviewZoom));
                }}
                aria-label="A4 preview zoom presets"
              >
                {ZOOM_STEPS.map((preset) => {
                  const isActive = previewZoom === preset;
                  const label =
                    preset === "fit"
                      ? isActive
                        ? `Fit (${zoomPercentLabel})`
                        : "Fit"
                      : `${Math.round(preset * 100)}%`;
                  return (
                    <ToggleGroupItem
                      key={String(preset)}
                      value={String(preset)}
                      className={cn(
                        "h-6 px-2 text-xs whitespace-nowrap",
                        isActive && "bg-primary text-primary-foreground hover:bg-primary/90",
                      )}
                    >
                      {label}
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>

              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Zoom in preview"
                onClick={() => handleStepZoom("in")}
                disabled={effectiveScale >= 1.25}
              >
                <HugeiconsIcon icon={SearchAddIcon} />
              </Button>
            </div>

            <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
              <HugeiconsIcon icon={PrinterIcon} data-icon="inline-start" />
              <span>Print</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="overflow-auto rounded-xl border bg-muted/60 p-2 sm:p-4">
          <div
            ref={pageBoxRef}
            className="relative mx-auto overflow-hidden"
            style={
              previewZoom === "fit"
                ? {
                    width: "100%",
                    maxWidth: A4_WIDTH_PX,
                    aspectRatio: `${A4_WIDTH_PX} / ${A4_HEIGHT_PX}`,
                  }
                : {
                    width: A4_WIDTH_PX * effectiveScale,
                    height: A4_HEIGHT_PX * effectiveScale,
                  }
            }
          >
            {model ? (
              <article
                aria-label={`${activeLetter?.subject ?? "TaxHoa Letter"} A4 Preview`}
                className="taxhoa-sans absolute top-0 left-0 origin-top-left overflow-hidden bg-white text-slate-700 shadow-lg ring-1 ring-slate-900/10"
                style={{
                  width: A4_WIDTH_PX,
                  height: A4_HEIGHT_PX,
                  transform: `scale(${effectiveScale})`,
                  visibility: previewZoom === "fit" && fitScale === null ? "hidden" : undefined,
                }}
              >
                <header
                  className="absolute inset-x-0 flex items-start justify-between border-b border-slate-200"
                  style={{
                    top: H.top,
                    marginInline: L.marginX,
                    paddingBottom: H.ruleGap,
                  }}
                >
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/taxhoa/logo.svg"
                      alt={`${liveTaxhoa.companyShort} logo`}
                      width={2711}
                      height={857}
                      style={{ width: H.logo.width, height: H.logo.height }}
                    />
                    <div
                      className="text-slate-600"
                      style={{
                        marginTop: H.taglineGap,
                        fontSize: H.tagline.fontSize,
                        lineHeight: `${H.tagline.lineHeight}px`,
                      }}
                    >
                      {liveTaxhoa.brandTagline}
                    </div>
                  </div>
                  <div
                    className="font-semibold text-slate-900 tabular-nums"
                    style={{
                      marginTop: (H.logo.height - H.date.lineHeight) / 2,
                      fontSize: H.date.fontSize,
                      lineHeight: `${H.date.lineHeight}px`,
                    }}
                  >
                    Date: {model.headerDate}
                  </div>
                </header>

                <div
                  className="absolute inset-x-0"
                  style={{ top: TAXHOA_CONTENT_TOP, paddingInline: L.marginX }}
                >
                  {model.recipientLines ? (
                    <div
                      style={{
                        fontSize: L.body.fontSize,
                        lineHeight: `${L.body.lineHeight}px`,
                        marginBottom: gap.lg,
                      }}
                    >
                      {model.recipientLines.map((line, i) => (
                        <div
                          key={i}
                          className={i === 1 ? "font-semibold text-slate-900" : undefined}
                        >
                          {line}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {model.subjectBanner ? (
                    <div
                      className="font-semibold text-slate-900"
                      style={{
                        fontSize: L.subject.fontSize,
                        lineHeight: `${L.subject.lineHeight}px`,
                        marginBottom: gap.lg,
                      }}
                    >
                      {model.subjectBanner.prefix}
                      <span style={{ color: L.accent }}>{model.subjectBanner.highlight}</span>
                    </div>
                  ) : null}

                  {model.headingTitle ? (
                    <div style={{ marginBottom: gap.xl }}>
                      <h2
                        className="font-bold tracking-tight text-slate-900"
                        style={{
                          fontSize: L.heading.fontSize,
                          lineHeight: `${L.heading.lineHeight}px`,
                        }}
                      >
                        {model.headingTitle}
                      </h2>
                      <div
                        style={{
                          marginTop: L.heading.ruleGap,
                          width: L.heading.ruleWidth,
                          height: L.heading.ruleHeight,
                          backgroundColor: L.accent,
                        }}
                      />
                    </div>
                  ) : null}

                  <div
                    className="font-semibold text-slate-900"
                    style={{
                      fontSize: L.salutation.fontSize,
                      lineHeight: `${L.salutation.lineHeight}px`,
                      marginBottom: gap.md,
                    }}
                  >
                    {model.salutation}
                  </div>

                  {model.blocks.map((block, idx) => {
                    const metrics = {
                      fontSize: block.fontSize,
                      lineHeight: `${block.lineHeight}px`,
                      marginBottom: block.spaceAfter,
                    };
                    if (block.kind === "paragraph") {
                      return (
                        <p key={idx} style={metrics}>
                          {block.runs.map((run, rIdx) =>
                            run.bold ? (
                              <strong key={rIdx} className="font-semibold text-slate-900">
                                {run.text}
                              </strong>
                            ) : (
                              <span key={rIdx}>{run.text}</span>
                            ),
                          )}
                        </p>
                      );
                    }
                    return (
                      <div key={idx} style={metrics}>
                        <div
                          className="font-semibold text-slate-900"
                          style={{ marginBottom: gap.xs }}
                        >
                          {block.label}
                        </div>
                        <ul className="flex flex-col" style={{ gap: gap.xs }}>
                          {block.items.map((item, bIdx) => (
                            <li
                              key={bIdx}
                              className="relative"
                              style={{ paddingLeft: L.bulletIndent }}
                            >
                              <span aria-hidden="true" className="absolute" style={{ left: 4 }}>
                                &bull;
                              </span>
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}

                  <div
                    className="font-medium"
                    style={{
                      fontSize: L.body.fontSize,
                      lineHeight: `${L.body.lineHeight}px`,
                      marginBottom: S.topGap,
                    }}
                  >
                    {model.closing}
                  </div>

                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center" style={{ gap: S.imageGap }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/taxhoa/seal.png"
                          alt="Company official seal"
                          width={129}
                          height={129}
                          style={{ width: S.seal.width, height: S.seal.height }}
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/taxhoa/sign.png"
                          alt="Authorized signatory signature"
                          width={128}
                          height={94}
                          style={{ width: S.sign.width, height: S.sign.height }}
                        />
                      </div>
                      <div
                        className="font-semibold text-slate-900"
                        style={{
                          marginTop: S.nameGap,
                          fontSize: S.name.fontSize,
                          lineHeight: `${S.name.lineHeight}px`,
                        }}
                      >
                        {liveTaxhoa.founderName}
                      </div>
                      <div
                        className="text-slate-600"
                        style={{ fontSize: S.meta.fontSize, lineHeight: `${S.meta.lineHeight}px` }}
                      >
                        <div>{liveTaxhoa.founderTitle}</div>
                        <div>{liveTaxhoa.company}</div>
                      </div>
                    </div>

                    {model.dualSignatory ? (
                      <div style={{ width: S.candidateColumnWidth }}>
                        <div className="flex items-center" style={{ height: S.seal.height }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/taxhoa/candidate-sign.png"
                            alt="Candidate acceptance signature"
                            width={1101}
                            height={682}
                            style={{ width: S.candidateSign.width, height: S.candidateSign.height }}
                          />
                        </div>
                        <div
                          className="font-medium text-slate-600"
                          style={{
                            marginTop: S.nameGap,
                            fontSize: S.meta.fontSize,
                            lineHeight: `${S.name.lineHeight}px`,
                          }}
                        >
                          Signature of the Candidate
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                <footer
                  className="absolute inset-x-0 flex items-center justify-between border-t border-slate-200"
                  style={{
                    bottom: F.bottom,
                    marginInline: L.marginX,
                    paddingTop: F.ruleGap,
                    fontSize: F.fontSize,
                    lineHeight: `${F.lineHeight}px`,
                  }}
                >
                  <span className="text-slate-600">{liveTaxhoa.orgAddress}</span>
                  <span className="font-semibold" style={{ color: L.accent }}>
                    {liveTaxhoa.supportEmail}
                  </span>
                </footer>
              </article>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Output:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
              {safeFileName}
            </code>
          </span>
          <span>A4 (595 &times; 842 pt) &bull; Inter embedded</span>
        </div>
      </CardContent>
    </Card>
  );
});
