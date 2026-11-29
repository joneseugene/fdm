import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";

import { cn } from "@/utils/twMerge";
import type { Trend } from "../types";

/** "+25%", "New", "No change" … compared with the previous period. Never color alone: arrow + words. */
function Delta({ trend, previousLabel }: { trend: Trend; previousLabel: string }) {
  const { value, previous } = trend;
  const diff = value - previous;
  const chip =
    diff === 0
      ? "No change"
      : previous === 0
        ? `+${value}`
        : `${diff > 0 ? "+" : "−"}${Math.round((Math.abs(diff) / previous) * 100)}%`;
  const Icon = diff > 0 ? ArrowUpRight : diff < 0 ? ArrowDownRight : Minus;
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-0.5 text-xs text-muted-foreground">
      <span
        className={cn(
          "inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium",
          diff > 0 && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
          diff < 0 && "bg-muted text-foreground",
          diff === 0 && "bg-muted",
        )}
      >
        <Icon className="size-3" aria-hidden />
        {chip}
      </span>
      <span title={`Compared with the ${previousLabel} (${previous})`}>
        vs {previousLabel}
      </span>
    </p>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  trend,
  previousLabel,
  hint,
  href,
  tone = "default",
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  trend?: Trend;
  previousLabel?: string;
  /** Shown when there's no trend, e.g. "3 unread". */
  hint?: React.ReactNode;
  href?: string;
  /** "attention" highlights something waiting for this person. */
  tone?: "default" | "attention";
}) {
  const body = (
    <div
      className={cn(
        "group relative flex h-full flex-col gap-3 rounded-2xl border bg-card p-4 transition-all sm:p-5",
        href && "hover:-translate-y-0.5 hover:shadow-soft",
        tone === "attention" && "border-primary/60 bg-primary/5",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span>
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground",
            tone === "attention" && "bg-primary text-primary-foreground",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="font-display text-3xl leading-none font-semibold tracking-tight tabular-nums sm:text-4xl">{value}</p>
      <div className="mt-auto flex min-h-5 items-center justify-between gap-2">
        {trend && previousLabel ? (
          <Delta trend={trend} previousLabel={previousLabel} />
        ) : (
          <p className="line-clamp-2 text-xs text-muted-foreground">{hint}</p>
        )}
        {href && (
          <ArrowRight
            className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden
          />
        )}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  );
}
