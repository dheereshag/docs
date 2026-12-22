import { connection } from "next/server";
import { Suspense } from "react";
import { AttentiveWorkspace } from "@/components/attentive/attentive-workspace";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedAllCandidates, getCachedAttentiveData } from "@/db/cached";

async function AttentiveContent(): Promise<React.JSX.Element> {
  await connection();
  const data = getCachedAttentiveData();
  const candidates = getCachedAllCandidates();
  return <AttentiveWorkspace data={data} candidates={candidates} />;
}

export default function AttentivePage(): React.JSX.Element {
  return (
    <Suspense
      fallback={<PageSpinner label="Loading Attentive studio..." className="min-h-[60vh]" />}
    >
      <AttentiveContent />
    </Suspense>
  );
}
