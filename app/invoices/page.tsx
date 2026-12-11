import { connection } from "next/server";
import { Suspense } from "react";
import { InvoicesWorkspace } from "@/components/invoices-workspace";
import { PageSpinner } from "@/components/ui/page-loader";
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
      fallback={<PageSpinner label="Loading invoices workspace..." className="min-h-[60vh]" />}
    >
      <InvoicesContent />
    </Suspense>
  );
}
