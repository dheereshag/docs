"use client";

import { TAXHOA_FONT_DESCRIPTORS } from "./taxhoa-fonts";
import {
  computeSvgRasterDimensions,
  type PdfAssetMap,
  type PdfFontMap,
  type RegisteredFontAsset,
  type ResolvedImageAsset,
} from "./types";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read asset blob"));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

async function rasterizeSvgAsset(url: string): Promise<ResolvedImageAsset> {
  const img = await loadImageElement(url);
  const { width, height } = computeSvgRasterDimensions(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);
  }
  return {
    dataUrl: canvas.toDataURL("image/png"),
    format: "PNG",
    width,
    height,
  };
}

export async function loadBrowserImageAsset(assetPath: string): Promise<ResolvedImageAsset | null> {
  try {
    const url = assetPath.startsWith("/") ? assetPath : `/${assetPath}`;
    if (url.toLowerCase().endsWith(".svg")) {
      return await rasterizeSvgAsset(url);
    }

    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const dataUrl = await blobToDataUrl(blob);
    const img = await loadImageElement(dataUrl);
    return {
      dataUrl,
      format: url.toLowerCase().endsWith(".png") ? "PNG" : "JPEG",
      width: img.naturalWidth || 200,
      height: img.naturalHeight || 80,
    };
  } catch {
    return null;
  }
}

export async function loadBrowserAssets(
  paths: Array<string | null | undefined>,
): Promise<PdfAssetMap> {
  const entries = await Promise.all(
    paths
      .filter((p): p is string => Boolean(p))
      .map(async (p) => [p, await loadBrowserImageAsset(p)] as const),
  );

  const map: PdfAssetMap = {};
  for (const [key, value] of entries) {
    if (value) {
      map[key] = value;
    }
  }
  return map;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

let cachedBrowserTaxhoaFonts: PdfFontMap | null = null;
let inflightTaxhoaFontsPromise: Promise<PdfFontMap> | null = null;

export async function loadBrowserTaxhoaFonts(): Promise<PdfFontMap> {
  if (cachedBrowserTaxhoaFonts) {
    return cachedBrowserTaxhoaFonts;
  }
  if (inflightTaxhoaFontsPromise) {
    return inflightTaxhoaFontsPromise;
  }

  inflightTaxhoaFontsPromise = (async () => {
    const loaded = await Promise.all(
      TAXHOA_FONT_DESCRIPTORS.map(async (descriptor): Promise<RegisteredFontAsset | null> => {
        try {
          const res = await fetch(descriptor.publicPath);
          if (!res.ok) return null;
          const buf = await res.arrayBuffer();
          return {
            vfsFileName: descriptor.vfsFileName,
            family: descriptor.family,
            style: descriptor.style,
            base64: arrayBufferToBase64(buf),
          };
        } catch {
          return null;
        }
      }),
    );

    const fonts = loaded.filter((item): item is RegisteredFontAsset => item !== null);
    if (fonts.length === TAXHOA_FONT_DESCRIPTORS.length) {
      cachedBrowserTaxhoaFonts = fonts;
    }
    inflightTaxhoaFontsPromise = null;
    return fonts;
  })();

  return inflightTaxhoaFontsPromise;
}
