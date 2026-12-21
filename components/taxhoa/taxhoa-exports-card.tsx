"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PdfExportRow } from "@/components/ui/pdf-export";
import { isTaxhoaLetterReady } from "@/lib/taxhoa/letter-content";
import type { TaxhoaLetterDTO, TaxhoaSettingsDTO } from "@/lib/types/taxhoa";

function getLetterSubtitle(letter: TaxhoaLetterDTO, taxhoa: TaxhoaSettingsDTO): string {
  if (letter.slug === "offer") {
    const comp = taxhoa.isUnpaidIntern ? "Unpaid Intern" : taxhoa.formattedSalaryInr;
    return `Released ${taxhoa.offerReleaseDate} \u2022 Accept by ${taxhoa.offerDeadline} \u2022 ${comp}`;
  }
  if (!isTaxhoaLetterReady(letter, taxhoa)) {
    return "Requires relieving date and letter issue date";
  }
  if (letter.slug === "experience") {
    return `Issued ${taxhoa.issueDate}`;
  }
  return `Relieved ${taxhoa.relievingDate} \u2022 Issued ${taxhoa.issueDate}`;
}

export function TaxhoaExportsCard({
  letters,
  liveTaxhoa,
  candidateFullName,
  downloadingTarget,
  onExportLetter,
}: {
  letters: TaxhoaLetterDTO[];
  liveTaxhoa: TaxhoaSettingsDTO;
  candidateFullName: string;
  downloadingTarget: string | null;
  onExportLetter: (letter: TaxhoaLetterDTO) => void;
}): React.JSX.Element {
  return (
    <Card className="lg:col-span-7">
      <CardHeader className="border-b">
        <CardTitle className="text-lg font-semibold tracking-tight">PDF Exports</CardTitle>
        <CardDescription>Export individual HR letters for {candidateFullName}.</CardDescription>
      </CardHeader>
      <CardContent className="divide-y p-0">
        {letters.map((letter) => {
          const ready = isTaxhoaLetterReady(letter, liveTaxhoa);
          return (
            <PdfExportRow
              key={letter.id}
              title={letter.subject}
              subtitle={getLetterSubtitle(letter, liveTaxhoa)}
              loading={downloadingTarget === letter.slug}
              disabled={downloadingTarget !== null || !ready}
              onExport={() => onExportLetter(letter)}
            />
          );
        })}
      </CardContent>
    </Card>
  );
}
