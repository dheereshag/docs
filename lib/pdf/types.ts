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
