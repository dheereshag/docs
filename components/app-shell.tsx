"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import {
  BankIcon,
  Database01Icon,
  File01Icon,
  File02Icon,
  Home01Icon,
  Invoice01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Home01Icon },
  { href: "/taxhoa", label: "Tax & Offer", icon: File01Icon },
  { href: "/attentive", label: "Attentive", icon: File02Icon },
  { href: "/invoices", label: "Invoices", icon: Invoice01Icon },
  { href: "/banks", label: "Bank Statements", icon: BankIcon },
] as const;

function DesktopSidebarNav(): React.JSX.Element {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary navigation" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-secondary text-primary"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            <HugeiconsIcon icon={item.icon} className="size-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function MobileTopNav(): React.JSX.Element {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="flex w-full items-center gap-1.5 overflow-x-auto pb-0.5"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Button
            key={item.href}
            variant={isActive ? "secondary" : "ghost"}
            size="sm"
            className={cn(isActive ? "text-primary font-medium" : "text-muted-foreground")}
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
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      {/* Slim Desktop Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:bg-card lg:px-4 lg:py-5">
        <div className="flex flex-col gap-6">
          <Link href="/" className="flex items-center gap-2.5 px-1">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-primary-foreground">
              DS
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold tracking-tight text-foreground">
                DocStudio
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                Payroll &amp; Compliance
              </span>
            </div>
          </Link>

          <Suspense
            fallback={
              <div className="flex h-8 items-center px-3">
                <Spinner className="size-4 text-muted-foreground" />
              </div>
            }
          >
            <DesktopSidebarNav />
          </Suspense>
        </div>

        <div className="flex items-center gap-2.5 rounded-lg border bg-muted/40 px-3 py-2.5">
          <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
            <HugeiconsIcon icon={Database01Icon} className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-foreground">Local Studio DB</p>
            <p className="truncate text-[11px] text-muted-foreground">SQLite &bull; jsPDF</p>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5">
          <Link href="/" className="flex w-fit items-center gap-2 font-semibold tracking-tight">
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary text-[11px] font-semibold text-primary-foreground">
              DS
            </span>
            <span className="text-sm">DocStudio</span>
          </Link>

          <Suspense
            fallback={
              <div className="flex h-8 items-center px-1">
                <Spinner className="size-4 text-muted-foreground" />
              </div>
            }
          >
            <MobileTopNav />
          </Suspense>
        </div>
      </header>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">{children}</div>
      </main>
    </div>
  );
}
