import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BankWorkspace } from "@/components/bank-workspace";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedAllCandidates, getCachedBankBySlug } from "@/db/cached";

async function BankDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.JSX.Element> {
  await connection();
  const { slug } = await params;
  const bank = getCachedBankBySlug(slug);
  if (!bank) {
    notFound();
  }
  const candidates = getCachedAllCandidates();
  return <BankWorkspace bank={bank} candidates={candidates} />;
}

export default function BankDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}): React.JSX.Element {
  return (
    <Suspense fallback={<PageSpinner label="Loading bank statement..." className="min-h-[60vh]" />}>
      <BankDetailContent params={params} />
    </Suspense>
  );
}
