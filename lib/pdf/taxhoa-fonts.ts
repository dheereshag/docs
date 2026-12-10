import type { PdfFontStyle } from "./types";

export interface TaxhoaFontDescriptor {
  publicPath: string;
  vfsFileName: string;
  family: "EBGaramond" | "Inter";
  style: PdfFontStyle;
}

export const TAXHOA_FONT_DESCRIPTORS: readonly TaxhoaFontDescriptor[] = [
  {
    publicPath: "/taxhoa/fonts/EBGaramond-Regular.ttf",
    vfsFileName: "EBGaramond-Regular.ttf",
    family: "EBGaramond",
    style: "normal",
  },
  {
    publicPath: "/taxhoa/fonts/EBGaramond-Medium.ttf",
    vfsFileName: "EBGaramond-Medium.ttf",
    family: "EBGaramond",
    style: "medium",
  },
  {
    publicPath: "/taxhoa/fonts/EBGaramond-SemiBold.ttf",
    vfsFileName: "EBGaramond-SemiBold.ttf",
    family: "EBGaramond",
    style: "semibold",
  },
  {
    publicPath: "/taxhoa/fonts/EBGaramond-Bold.ttf",
    vfsFileName: "EBGaramond-Bold.ttf",
    family: "EBGaramond",
    style: "bold",
  },
  {
    publicPath: "/taxhoa/fonts/EBGaramond-Italic.ttf",
    vfsFileName: "EBGaramond-Italic.ttf",
    family: "EBGaramond",
    style: "italic",
  },
  {
    publicPath: "/taxhoa/fonts/Inter-Regular.ttf",
    vfsFileName: "Inter-Regular.ttf",
    family: "Inter",
    style: "normal",
  },
  {
    publicPath: "/taxhoa/fonts/Inter-Medium.ttf",
    vfsFileName: "Inter-Medium.ttf",
    family: "Inter",
    style: "medium",
  },
  {
    publicPath: "/taxhoa/fonts/Inter-SemiBold.ttf",
    vfsFileName: "Inter-SemiBold.ttf",
    family: "Inter",
    style: "semibold",
  },
  {
    publicPath: "/taxhoa/fonts/Inter-Bold.ttf",
    vfsFileName: "Inter-Bold.ttf",
    family: "Inter",
    style: "bold",
  },
  {
    publicPath: "/taxhoa/fonts/Inter-Italic.ttf",
    vfsFileName: "Inter-Italic.ttf",
    family: "Inter",
    style: "italic",
  },
] as const;
