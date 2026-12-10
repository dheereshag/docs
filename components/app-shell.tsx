"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BankIcon, File01Icon, Home01Icon, Invoice01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Home01Icon },
  { href: "/taxhoa", label: "TaxHoa Letters", icon: File01Icon },
  { href: "/invoices", label: "Invoices", icon: Invoice01Icon },
  { href: "/banks", label: "Bank Statements", icon: BankIcon },
] as const;

function AppNav(): React.JSX.Element {
  const pathname = usePathname();

  return (
    <nav className="flex flex-wrap items-center gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Button
            key={item.href}
            variant={isActive ? "default" : "ghost"}
            size="sm"
            render={<Link href={item.href} />}
            nativeButton={false}
          >
            <HugeiconsIcon icon={item.icon} data-icon="inline-start" />
            <span>{item.label}</span>
          </Button>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
              DS
            </span>
            <span>Document Studio</span>
          </Link>

          <Suspense fallback={<Skeleton className="h-8 w-72" />}>
            <AppNav />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
