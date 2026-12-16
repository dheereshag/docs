export const PDF_SVG_RASTER_WIDTH = 480;

export function computeSvgRasterDimensions(
  naturalWidth: number,
  naturalHeight: number,
  targetWidth: number = PDF_SVG_RASTER_WIDTH,
): { width: number; height: number } {
  const safeWidth = naturalWidth > 0 ? naturalWidth : 200;
  const safeHeight = naturalHeight > 0 ? naturalHeight : 50;
  return {
    width: targetWidth,
    height: Math.max(1, Math.round(targetWidth * (safeHeight / safeWidth))),
  };
}

export interface ResolvedImageAsset {
  dataUrl: string;
  format: "PNG" | "JPEG";
  width: number;
  height: number;
}

export type PdfAssetMap = Record<string, ResolvedImageAsset>;

export type PdfFontStyle = "normal" | "medium" | "semibold" | "bold" | "italic";

export interface RegisteredFontAsset {
  vfsFileName: string;
  family: string;
  style: PdfFontStyle;
  base64: string;
}

export type PdfFontMap = RegisteredFontAsset[];
