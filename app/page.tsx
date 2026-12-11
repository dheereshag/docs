import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { BankIcon, File01Icon, Invoice01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CandidateManager } from "@/components/candidates/candidate-manager";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedCandidatesWithUsage } from "@/db/cached";

const MODULES = [
  {
    href: "/taxhoa",
    title: "TaxHoa HR Letters",
    description: "Offer, Experience, and Relieving letters",
    tableName: "taxhoa_settings",
    icon: File01Icon,
    highlights: ["Linked via candidate_id FK", "Offer, Experience & Relieving PDFs"],
  },
  {
    href: "/invoices",
    title: "Contractor Invoices",
    description: "Monthly contractor invoice slips with historical FX sync",
    tableName: "invoice_settings",
    icon: Invoice01Icon,
    highlights: ["Linked via candidate_id FK", "Batch & single jsPDF exports"],
  },
  {
    href: "/banks",
    title: "Bank Statements",
    description: "Multi-bank statement ledgers with optional PDF password encryption",
    tableName: "banks",
    icon: BankIcon,
    highlights: ["Linked via candidate_id FK", "Encrypted jsPDF statements"],
  },
] as const;

async function CandidatesSection(): Promise<React.JSX.Element> {
  await connection();
  const candidates = getCachedCandidatesWithUsage();
  return <CandidateManager candidates={candidates} />;
}

export default function HomePage(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Document Studio</h1>
          <Badge variant="secondary" className="font-mono">
            data/studio.db
          </Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Modular document generators backed by a unified SQLite database, shared{" "}
          <code className="font-mono">candidates</code> foreign keys, Drizzle ORM, and native{" "}
          <code className="font-mono">jsPDF</code> builders.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {MODULES.map((mod) => (
          <Link
            key={mod.href}
            href={mod.href}
            className="block transition-transform hover:-translate-y-0.5"
          >
            <Card className="flex h-full flex-col justify-between">
              <CardHeader>
                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                  <HugeiconsIcon icon={mod.icon} className="size-4" />
                </span>
                <CardAction>
                  <Badge variant="outline" className="font-mono">
                    {mod.tableName}
                  </Badge>
                </CardAction>
                <CardTitle>{mod.title}</CardTitle>
                <CardDescription>{mod.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                {mod.highlights.map((item) => (
                  <div key={item}>&bull; {item}</div>
                ))}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Suspense fallback={<PageSpinner label="Loading candidates..." className="min-h-56" />}>
        <CandidatesSection />
      </Suspense>
    </div>
  );
}
