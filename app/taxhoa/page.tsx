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
        // Mirrors the real workspace footprint so streaming in the content does not shift layout.
        <div className="flex flex-col gap-6">
          <Skeleton className="h-[150px] w-full rounded-xl sm:h-32" />
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <Skeleton className="h-[750px] rounded-xl lg:col-span-5" />
            <div className="flex flex-col gap-4 rounded-xl border p-4 lg:col-span-7">
              <Skeleton className="h-9 w-full rounded-lg" />
              <Skeleton className="mx-auto aspect-[595/842] w-full max-w-[595px] rounded-xl" />
            </div>
          </div>
        </div>
      }
    >
      <TaxhoaContent />
    </Suspense>
  );
}
