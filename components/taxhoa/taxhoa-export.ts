import { toSafeFileSegment } from "@/lib/candidates/format";
import type { CandidateDTO } from "@/lib/types/candidate";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

const TAXHOA_ASSET_PATHS = [
  "/taxhoa/logo.svg",
  "/taxhoa/seal.png",
  "/taxhoa/sign.png",
  "/taxhoa/candidate-sign.png",
] as const;

export async function exportTaxhoaLettersPdf(params: {
  targets: TaxhoaLetterDTO[];
  taxhoa: TaxhoaSettingsDTO;
  candidate: CandidateDTO;
}): Promise<string> {
  const { targets, taxhoa, candidate } = params;
  const [{ loadBrowserAssets, loadBrowserTaxhoaFonts }, { buildTaxhoaPdf }] = await Promise.all([
    import("@/lib/pdf/browser-assets"),
    import("@/lib/pdf/taxhoa"),
  ]);
  const [assets, fonts] = await Promise.all([
    loadBrowserAssets([...TAXHOA_ASSET_PATHS]),
    loadBrowserTaxhoaFonts(),
  ]);
  const safeName = toSafeFileSegment(candidate.fullName);
  for (const letter of targets) {
    const doc = buildTaxhoaPdf({ letter, taxhoa, assets, fonts });
    doc.save(`${letter.pdfFilePrefix}${safeName}.pdf`);
  }
  return targets.length === 1
    ? `Exported ${targets[0]?.subject ?? "letter"} PDF.`
    : `Exported ${targets.length} TaxHoa PDFs.`;
}
