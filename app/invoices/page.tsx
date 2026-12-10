import { connection } from "next/server";
import { Suspense } from "react";
import { InvoicesWorkspace } from "@/components/invoices-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { getCachedAllCandidates, getCachedInvoicesData } from "@/db/cached";

async function InvoicesContent(): Promise<React.JSX.Element> {
  await connection();
  const { settings, invoices } = getCachedInvoicesData();
  const candidates = getCachedAllCandidates();
  return <InvoicesWorkspace settings={settings} invoices={invoices} candidates={candidates} />;
}

export default function InvoicesPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-xl lg:col-span-5" />
          <Skeleton className="h-96 rounded-xl lg:col-span-7" />
        </div>
      }
    >
      <InvoicesContent />
    </Suspense>
  );
}
