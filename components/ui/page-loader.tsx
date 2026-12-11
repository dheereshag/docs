import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export function PageSpinner({
  label = "Loading...",
  className,
}: {
  label?: string;
  className?: string;
}): React.JSX.Element {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 rounded-xl border bg-card/50 p-8 text-sm text-muted-foreground",
        className,
      )}
    >
      <Spinner className="size-6 text-primary" />
      <span>{label}</span>
    </div>
  );
}
