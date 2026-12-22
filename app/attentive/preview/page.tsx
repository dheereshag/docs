import { connection } from "next/server";
import { Suspense } from "react";
import { AttentiveHtmlPreview } from "@/components/attentive/attentive-html-preview";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedAttentiveData } from "@/db/cached";

async function AttentivePreviewContent(): Promise<React.JSX.Element> {
  await connection();
  const data = getCachedAttentiveData();
  return <AttentiveHtmlPreview data={data} />;
}

export default function AttentivePreviewPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={<PageSpinner label="Rendering Attentive preview..." className="min-h-[60vh]" />}
    >
      <AttentivePreviewContent />
    </Suspense>
  );
}
