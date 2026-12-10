"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { PrinterIcon, SearchAddIcon, SearchMinusIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { TaxhoaLetterTab, TaxhoaPreviewZoom } from "@/lib/stores/taxhoa-ui-store";
import { buildTaxhoaLetterDocument } from "@/lib/taxhoa/letter-content";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";
import { cn } from "@/lib/utils";

const ZOOM_STEPS: readonly TaxhoaPreviewZoom[] = ["fit", 0.75, 0.9, 1, 1.25];
const NUMERIC_ZOOM_STEPS: readonly Exclude<TaxhoaPreviewZoom, "fit">[] = [0.75, 0.9, 1, 1.25];
const A4_WIDTH_PX = 595;
const A4_HEIGHT_PX = 842;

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
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState<number>(640);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = (): void => setStageWidth(el.clientWidth);
    updateWidth();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setStageWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fitScale = Math.min(1, Math.max(0.45, (stageWidth - 32) / A4_WIDTH_PX));
  const effectiveScale = previewZoom === "fit" ? fitScale : previewZoom;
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={activeTab} onValueChange={(val) => onSelectTab(val as TaxhoaLetterTab)}>
            <TabsList>
              {LETTER_TABS.map((tab) => (
                <TabsTrigger key={tab.slug} value={tab.slug}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border bg-background p-0.5">
              <Button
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
                        "h-6 px-2 text-xs",
                        isActive && "bg-primary text-primary-foreground hover:bg-primary/90",
                      )}
                    >
                      {label}
                    </ToggleGroupItem>
                  );
                })}
              </ToggleGroup>

              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="Zoom in preview"
                onClick={() => handleStepZoom("in")}
                disabled={effectiveScale >= 1.25}
              >
                <HugeiconsIcon icon={SearchAddIcon} />
              </Button>
            </div>

            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <HugeiconsIcon icon={PrinterIcon} data-icon="inline-start" />
              <span className="hidden sm:inline">Print</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div ref={stageRef} className="overflow-auto rounded-xl border bg-muted/60 p-4">
          {model ? (
            <div
              className="mx-auto"
              style={{
                width: `${Math.round(A4_WIDTH_PX * effectiveScale)}px`,
                height: `${Math.round(A4_HEIGHT_PX * effectiveScale)}px`,
              }}
            >
              <article
                aria-label={`${activeLetter?.subject ?? "TaxHoa Letter"} A4 Preview`}
                className="taxhoa-sans relative flex h-[842px] w-[595px] origin-top-left flex-col justify-between overflow-hidden bg-white text-slate-700 shadow-lg ring-1 ring-slate-900/10"
                style={{ transform: `scale(${effectiveScale})` }}
              >
                <div>
                  <div className="h-[4px] w-full bg-[#0f766e]" />

                  <div className="pt-[30px]" style={{ paddingInline: `${model.marginX}px` }}>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-[14px]">
                      <div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/taxhoa/logo.svg"
                          alt={`${liveTaxhoa.companyShort} logo`}
                          className="h-[30px] w-auto"
                        />
                        <div className="mt-1.5 text-[8.5px] font-normal text-slate-600">
                          {liveTaxhoa.brandTagline}
                        </div>
                      </div>
                      <div className="pt-2 text-right text-[9.5px] font-semibold text-slate-800 tabular-nums">
                        Date: {model.headerDate}
                      </div>
                    </div>
                  </div>

                  <div className="pt-[22px]" style={{ paddingInline: `${model.marginX}px` }}>
                    {model.recipientLines ? (
                      <div className="mb-3 text-[9.5px] leading-[13px] text-slate-700">
                        {model.recipientLines.map((line, i) => (
                          <div key={i} className={i === 1 ? "font-bold text-slate-900" : undefined}>
                            {line}
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {model.subjectBanner ? (
                      <div className="taxhoa-serif mb-4 pt-1 text-[13px] font-bold text-slate-900">
                        {model.subjectBanner.prefix}
                        <span className="text-[#0f766e]">{model.subjectBanner.highlight}</span>
                      </div>
                    ) : null}

                    {model.headingTitle ? (
                      <div className="mb-6 pt-2">
                        <h2 className="taxhoa-serif text-[22px] leading-tight font-bold text-slate-900">
                          {model.headingTitle}
                        </h2>
                        <div className="mt-2 h-[2px] w-[52px] bg-[#0f766e]" />
                      </div>
                    ) : null}

                    <div
                      className={cn(
                        "taxhoa-serif font-semibold text-slate-900",
                        model.slug === "offer" ? "mb-3 text-[11.5px]" : "mb-4 pt-1 text-[12.5px]",
                      )}
                    >
                      {model.salutation}
                    </div>

                    <div className="text-slate-700">
                      {model.blocks.map((block, idx) => {
                        if (block.kind === "paragraph") {
                          return (
                            <p
                              key={idx}
                              style={{
                                fontSize: `${block.fontSize}px`,
                                lineHeight: `${block.lineHeight}px`,
                                marginBottom: `${block.spaceAfter}px`,
                              }}
                            >
                              {block.runs.map((run, rIdx) =>
                                run.bold ? (
                                  <strong key={rIdx} className="font-bold text-slate-900">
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
                          <div
                            key={idx}
                            style={{
                              fontSize: `${block.fontSize}px`,
                              lineHeight: `${block.lineHeight}px`,
                              marginBottom: `${block.spaceAfter}px`,
                            }}
                          >
                            <div className="font-bold text-slate-900">{block.label}</div>
                            <ul className="mt-1 flex flex-col gap-0.5 pl-3">
                              {block.items.map((item, bIdx) => (
                                <li key={bIdx} className="flex gap-2">
                                  <span aria-hidden="true">&bull;</span>
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>

                    <div
                      className={cn(
                        "font-medium text-slate-700",
                        model.slug === "offer" ? "pt-1 text-[9.5px]" : "pt-1 text-[10.5px]",
                      )}
                    >
                      {model.closing}
                    </div>

                    <div
                      className={cn(
                        "pt-3",
                        model.dualSignatory && "flex items-end justify-between",
                      )}
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/taxhoa/seal.png"
                            alt="Company official seal"
                            className="h-[54px] w-auto"
                          />
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/taxhoa/sign.png"
                            alt="Authorized signatory signature"
                            className="h-[42px] w-auto"
                          />
                        </div>
                        <div className="taxhoa-serif mt-2 text-[11px] font-bold text-slate-900">
                          {liveTaxhoa.founderName}
                        </div>
                        <div className="text-[9px] text-slate-600">{liveTaxhoa.founderTitle}</div>
                        <div className="text-[9px] text-slate-600">{liveTaxhoa.company}</div>
                      </div>

                      {model.dualSignatory ? (
                        <div className="w-[150px]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/taxhoa/candidate-sign.png"
                            alt="Candidate acceptance signature"
                            className="ml-5 h-[42px] w-auto"
                          />
                          <div className="mt-4 text-[9px] font-medium text-slate-600">
                            Signature of the Candidate
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="pb-[28px]" style={{ paddingInline: `${model.marginX}px` }}>
                  <div className="flex items-center justify-between border-t border-slate-200 pt-[10px] text-[8.5px]">
                    <span className="text-slate-600">{liveTaxhoa.orgAddress}</span>
                    <span className="font-semibold text-[#0f766e]">{liveTaxhoa.supportEmail}</span>
                  </div>
                </div>
              </article>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Output:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
              {safeFileName}
            </code>
          </span>
          <span>A4 (595 &times; 842 pt) &bull; EB Garamond + Inter embedded</span>
        </div>
      </CardContent>
    </Card>
  );
});
