import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { TAXHOA_FONT_DESCRIPTORS } from "./taxhoa-fonts";
import {
  PDF_SVG_RASTER_WIDTH,
  type PdfAssetMap,
  type PdfFontMap,
  type ResolvedImageAsset,
} from "./types";

function readImageDimensionsFromPng(buffer: Buffer): { width: number; height: number } {
  if (buffer.length >= 24 && buffer.toString("ascii", 1, 4) === "PNG") {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  return { width: 200, height: 80 };
}

function readImageDimensionsFromJpeg(buffer: Buffer): { width: number; height: number } {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  return { width: 200, height: 80 };
}

const cachedNodeImageAssets = new Map<string, ResolvedImageAsset | null>();

export function loadNodeImageAsset(publicRelativePath: string): ResolvedImageAsset | null {
  const normalized = publicRelativePath.replace(/^\/+/, "");
  if (cachedNodeImageAssets.has(normalized)) {
    return cachedNodeImageAssets.get(normalized) ?? null;
  }

  const fullPath = path.join(process.cwd(), "public", normalized);
  if (!fs.existsSync(fullPath)) {
    cachedNodeImageAssets.set(normalized, null);
    return null;
  }

  const ext = path.extname(fullPath).toLowerCase();
  if (ext === ".svg") {
    const svgText = fs.readFileSync(fullPath, "utf8");
    const resvg = new Resvg(svgText, {
      fitTo: { mode: "width", value: PDF_SVG_RASTER_WIDTH },
    });
    const rendered = resvg.render();
    const pngBuffer = Buffer.from(rendered.asPng());
    const asset: ResolvedImageAsset = {
      dataUrl: `data:image/png;base64,${pngBuffer.toString("base64")}`,
      format: "PNG",
      width: rendered.width,
      height: rendered.height,
    };
    cachedNodeImageAssets.set(normalized, asset);
    return asset;
  }

  const fileBuffer = fs.readFileSync(fullPath);
  if (ext === ".png") {
    const dims = readImageDimensionsFromPng(fileBuffer);
    const asset: ResolvedImageAsset = {
      dataUrl: `data:image/png;base64,${fileBuffer.toString("base64")}`,
      format: "PNG",
      ...dims,
    };
    cachedNodeImageAssets.set(normalized, asset);
    return asset;
  }

  const dims = readImageDimensionsFromJpeg(fileBuffer);
  const asset: ResolvedImageAsset = {
    dataUrl: `data:image/jpeg;base64,${fileBuffer.toString("base64")}`,
    format: "JPEG",
    ...dims,
  };
  cachedNodeImageAssets.set(normalized, asset);
  return asset;
}

export function loadNodeAssets(paths: Array<string | null | undefined>): PdfAssetMap {
  const assets: PdfAssetMap = {};
  for (const p of paths) {
    if (!p) continue;
    const resolved = loadNodeImageAsset(p);
    if (resolved) {
      assets[p] = resolved;
    }
  }
  return assets;
}

let cachedNodeTaxhoaFonts: PdfFontMap | null = null;

export function loadNodeTaxhoaFonts(): PdfFontMap {
  if (cachedNodeTaxhoaFonts) {
    return cachedNodeTaxhoaFonts;
  }

  const fonts: PdfFontMap = [];
  for (const descriptor of TAXHOA_FONT_DESCRIPTORS) {
    const normalized = descriptor.publicPath.replace(/^\/+/, "");
    const fullPath = path.join(process.cwd(), "public", normalized);
    if (!fs.existsSync(fullPath)) {
      continue;
    }
    const base64 = fs.readFileSync(fullPath).toString("base64");
    fonts.push({
      vfsFileName: descriptor.vfsFileName,
      family: descriptor.family,
      style: descriptor.style,
      base64,
    });
  }

  if (fonts.length === TAXHOA_FONT_DESCRIPTORS.length) {
    cachedNodeTaxhoaFonts = fonts;
  }
  return fonts;
}
