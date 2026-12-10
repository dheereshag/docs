import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BankWorkspace } from "@/components/bank-workspace";
import { Skeleton } from "@/components/ui/skeleton";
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
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <BankDetailContent params={params} />
    </Suspense>
  );
}
