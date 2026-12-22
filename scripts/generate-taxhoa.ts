import { getTaxhoaData } from "@/db/taxhoa/queries";
import { toSafeFileSegment } from "@/lib/candidates/format";
import { loadNodeAssets, loadNodeTaxhoaFonts } from "@/lib/pdf/node-assets";
import { buildTaxhoaHikePdf, buildTaxhoaPdf } from "@/lib/pdf/taxhoa";
import { getTaxhoaHikePdfFileName } from "@/lib/taxhoa/format";
import { isTaxhoaLetterReady } from "@/lib/taxhoa/letter-content";
import { writePdfToOutput } from "./utils";

export function runGenerateTaxhoa(): void {
  const taxhoa = getTaxhoaData();
  const safeName = toSafeFileSegment(taxhoa.candidate.fullName);
  const assets = loadNodeAssets(["/taxhoa/logo.svg", "/taxhoa/seal.png", "/taxhoa/sign.png"]);
  const fonts = loadNodeTaxhoaFonts();

  for (const letter of taxhoa.letters) {
    if (!isTaxhoaLetterReady(letter, taxhoa)) {
      console.log(`Skipping ${letter.subject}: requires relievingDate and issueDate.`);
      continue;
    }
    const doc = buildTaxhoaPdf({ letter, taxhoa, assets, fonts });
    const fileName = `${letter.pdfFilePrefix}${safeName}.pdf`;
    const { outputPath, sizeBytes } = writePdfToOutput(doc, `taxhoa/${fileName}`);
    console.log(`Generated ${fileName} -> ${outputPath} (${(sizeBytes / 1024).toFixed(2)} KB)`);
  }

  for (const hike of taxhoa.hikes) {
    const doc = buildTaxhoaHikePdf({ hike, taxhoa, assets, fonts });
    const fileName = getTaxhoaHikePdfFileName(taxhoa.candidate.fullName, hike.effectiveDateIso);
    const { outputPath, sizeBytes } = writePdfToOutput(doc, `taxhoa/${fileName}`);
    console.log(`Generated ${fileName} -> ${outputPath} (${(sizeBytes / 1024).toFixed(2)} KB)`);
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/generate-taxhoa.ts")) {
  runGenerateTaxhoa();
}
