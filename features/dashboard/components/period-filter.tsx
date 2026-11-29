"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/utils/twMerge";
import { PERIOD_LABELS, PERIODS, type Period } from "../periods";

/**
 * Period switcher for the dashboard. Keeps the choice in the URL (?period=)
 * so it survives refreshes and can be shared; the page dims while loading.
 */
export function PeriodFilter({ value }: { value: Period }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();

  const go = (period: Period) =>
    start(() => router.replace(period === "30d" ? pathname : `${pathname}?period=${period}`, { scroll: false }));

  return (
    <div className="flex min-w-0 items-center gap-2" data-pending={pending ? "" : undefined}>
      <div
        role="radiogroup"
        aria-label="Time period"
        className="scrollbar-thin flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-full border bg-card p-1 shadow-xs"
      >
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={p === value}
            aria-label={PERIOD_LABELS[p].long}
            onClick={() => p !== value && go(p)}
            className={cn(
              "shrink-0 grow rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:grow-0 sm:text-sm",
              p === value
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <span className="sm:hidden">{PERIOD_LABELS[p].tiny}</span>
            <span className="hidden sm:inline">{PERIOD_LABELS[p].short}</span>
          </button>
        ))}
      </div>
      <Button
        variant="outline"
        size="icon"
        className="size-9 shrink-0 rounded-full"
        aria-label="Refresh"
        disabled={pending}
        onClick={() => start(() => router.refresh())}
      >
        <RotateCw className={cn(pending && "animate-spin")} />
      </Button>
    </div>
  );
}
