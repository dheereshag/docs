import { connection } from "next/server";
import { Suspense } from "react";
import { TaxhoaWorkspace } from "@/components/taxhoa/taxhoa-workspace";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedAllCandidates, getCachedTaxhoaData } from "@/db/cached";

async function TaxhoaContent(): Promise<React.JSX.Element> {
  await connection();
  const taxhoa = getCachedTaxhoaData();
  const candidates = getCachedAllCandidates();
  return <TaxhoaWorkspace taxhoa={taxhoa} candidates={candidates} />;
}

export default function TaxhoaPage(): React.JSX.Element {
  return (
    <Suspense fallback={<PageSpinner label="Loading TaxHoa studio..." className="min-h-[60vh]" />}>
      <TaxhoaContent />
    </Suspense>
  );
}
