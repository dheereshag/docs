import { getInvoicesData } from "@/db/invoice/queries";
import { buildInvoicePdf } from "@/lib/pdf/invoice";
import { writePdfToOutput } from "./utils";

export function runGenerateInvoices(): void {
  const { settings, invoices } = getInvoicesData();

  for (const slip of invoices) {
    const doc = buildInvoicePdf({ settings, slip });
    const fileName = `Invoice - ${slip.buyer} - ${slip.dueDateIso}.pdf`;
    const { outputPath, sizeBytes } = writePdfToOutput(doc, `invoices/${fileName}`);
    console.log(
      `Generated ${fileName} (${slip.monthLabel}) -> ${outputPath} (${(sizeBytes / 1024).toFixed(2)} KB)`,
    );
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/generate-invoices.ts")) {
  runGenerateInvoices();
}
