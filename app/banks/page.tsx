import { connection } from "next/server";
import { Suspense } from "react";
import { BanksDirectory } from "@/components/banks-directory";
import { Skeleton } from "@/components/ui/skeleton";
import { getCachedAllBanks, getCachedAllCandidates } from "@/db/cached";

async function BanksContent(): Promise<React.JSX.Element> {
  await connection();
  const banks = getCachedAllBanks();
  const candidates = getCachedAllCandidates();
  return <BanksDirectory banks={banks} candidates={candidates} />;
}

export default function BanksPage(): React.JSX.Element {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
      <BanksContent />
    </Suspense>
  );
}
