import { getAttentiveData } from "@/db/attentive/queries";
import { toSafeFileSegment } from "@/lib/candidates/format";
import { buildAttentivePdf } from "@/lib/pdf/attentive";
import { loadNodeAssets } from "@/lib/pdf/node-assets";
import { writePdfToOutput } from "./utils";

export function runGenerateAttentive(): void {
  const data = getAttentiveData();
  const safeName = toSafeFileSegment(data.candidate.fullName);
  const assets = loadNodeAssets(["/attentive/logo.png", "/attentive/signplusseal.jpg"]);
  const doc = buildAttentivePdf({ data, assets });
  const fileName = `Attentive_Offer_Letter_${safeName}.pdf`;
  const { outputPath, sizeBytes } = writePdfToOutput(doc, `attentive/${fileName}`);
  console.log(`Generated ${fileName} -> ${outputPath} (${(sizeBytes / 1024).toFixed(2)} KB)`);
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/generate-attentive.ts")) {
  runGenerateAttentive();
}
