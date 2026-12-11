import { connection } from "next/server";
import { Suspense } from "react";
import { BanksDirectory } from "@/components/banks-directory";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedAllBanks, getCachedAllCandidates } from "@/db/cached";

async function BanksContent(): Promise<React.JSX.Element> {
  await connection();
  const banks = getCachedAllBanks();
  const candidates = getCachedAllCandidates();
  return <BanksDirectory banks={banks} candidates={candidates} />;
}

export default function BanksPage(): React.JSX.Element {
  return (
    <Suspense fallback={<PageSpinner label="Loading bank suites..." className="min-h-[60vh]" />}>
      <BanksContent />
    </Suspense>
  );
}
