import { connection } from "next/server";
import { Suspense } from "react";
import { TaxhoaWorkspace } from "@/components/taxhoa/taxhoa-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { getCachedAllCandidates, getCachedTaxhoaData } from "@/db/cached";

async function TaxhoaContent(): Promise<React.JSX.Element> {
  await connection();
  const taxhoa = getCachedTaxhoaData();
  const candidates = getCachedAllCandidates();
  return <TaxhoaWorkspace taxhoa={taxhoa} candidates={candidates} />;
}

export default function TaxhoaPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-6">
          <Skeleton className="h-28 w-full rounded-xl" />
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 rounded-xl lg:col-span-5" />
            <Skeleton className="h-96 rounded-xl lg:col-span-7" />
          </div>
        </div>
      }
    >
      <TaxhoaContent />
    </Suspense>
  );
}
