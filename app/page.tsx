import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  ArrowRight01Icon,
  BankIcon,
  File01Icon,
  File02Icon,
  Invoice01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CandidateManager } from "@/components/candidates/candidate-manager";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSpinner } from "@/components/ui/page-loader";
import { getCachedCandidatesWithUsage } from "@/db/cached";

const MODULES = [
  {
    href: "/taxhoa",
    title: "TaxHoa HR Letters",
    description: "Offer, Experience, and Relieving letters with date range scheduling.",
    icon: File01Icon,
  },
  {
    href: "/attentive",
    title: "Attentive Offer Letter",
    description: "2-page Employment Offer & Annexure-1 with live CTC breakdown.",
    icon: File02Icon,
  },
  {
    href: "/invoices",
    title: "Contractor Invoices",
    description: "Monthly contractor invoice slips with live USD/INR exchange rate sync.",
    icon: Invoice01Icon,
  },
  {
    href: "/banks",
    title: "Bank Statements",
    description: "Account statement ledgers with optional PDF password protection.",
    icon: BankIcon,
  },
] as const;

async function CandidatesSection(): Promise<React.JSX.Element> {
  await connection();
  const candidates = getCachedCandidatesWithUsage();
  return <CandidateManager candidates={candidates} />;
}

export default function HomePage(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Document Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage candidate profiles and export TaxHoa letters, Attentive offers, monthly invoices,
          and bank statements.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((mod) => (
          <Link key={mod.href} href={mod.href} className="group block">
            <Card className="flex h-full flex-col justify-between transition-colors group-hover:border-primary/40 group-hover:bg-accent/30">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
                    <HugeiconsIcon icon={mod.icon} className="size-4" />
                  </span>
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  />
                </div>
                <CardTitle className="pt-2 text-base">{mod.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-xs leading-relaxed">
                  {mod.description}
                </CardDescription>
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
