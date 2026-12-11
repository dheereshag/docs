"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BankIcon, File01Icon, Home01Icon, Invoice01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Home01Icon },
  { href: "/taxhoa", label: "TaxHoa Letters", icon: File01Icon },
  { href: "/invoices", label: "Invoices", icon: Invoice01Icon },
  { href: "/banks", label: "Bank Statements", icon: BankIcon },
] as const;

function AppNav(): React.JSX.Element {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="flex w-full items-center gap-1.5 overflow-x-auto pb-0.5 sm:w-auto sm:pb-0"
    >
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
      <header className="sticky top-0 z-30 border-b bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
          <Link href="/" className="flex w-fit items-center gap-2.5 font-semibold tracking-tight">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground shadow-xs">
              DS
            </span>
            <span className="text-base">Document Studio</span>
          </Link>

          <Suspense
            fallback={
              <div className="flex h-8 items-center px-2">
                <Spinner className="size-4 text-muted-foreground" />
              </div>
            }
          >
            <AppNav />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-7">{children}</main>
    </div>
  );
}
