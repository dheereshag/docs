import fs from "node:fs";
import path from "node:path";
import type { jsPDF } from "jspdf";

export function writePdfToOutput(
  doc: jsPDF,
  relativePath: string,
): { outputPath: string; sizeBytes: number } {
  const outputPath = path.resolve(process.cwd(), "output", relativePath);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const arrayBuffer = doc.output("arraybuffer");
  const buffer = Buffer.from(arrayBuffer);
  fs.writeFileSync(outputPath, buffer);
  return { outputPath, sizeBytes: buffer.byteLength };
}
