"use client";

import { useState } from "react";

import { cn } from "@/utils/twMerge";

type Point = { label: string; tooltip: string; value: number };

/** A round axis top: 1, 2, 5 × 10ⁿ, at least 4 so small counts don't fill the chart. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map((m) => m * step).find((v) => v >= max) ?? max;
}

/**
 * Single-series column chart (counts over time). Thin columns with rounded
 * tops on a shared baseline, recessive gridlines, a hover/focus tooltip on
 * every column, and a table for screen readers.
 */
export function BarChart({
  data,
  unit,
  className,
}: {
  data: Point[];
  /** Singular/plural unit for tooltips, e.g. ["message", "messages"]. */
  unit: [string, string];
  className?: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [max, max / 2, 0];
  // Keep axis labels from colliding: at most ~7 across.
  const every = Math.ceil(data.length / 7);
  const total = data.reduce((s, d) => s + d.value, 0);
  const shown = active !== null ? data[active] : null;

  return (
    <figure className={cn("grid gap-2", className)}>
      <div className="relative grid grid-cols-[auto_1fr] gap-x-2">
        {/* Y axis */}
        <div className="flex h-40 flex-col justify-between pb-px text-right text-[10px] text-muted-foreground tabular-nums sm:h-48">
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </span>
          ))}
        </div>

        <div className="relative h-40 sm:h-48" onMouseLeave={() => setActive(null)}>
          {/* Gridlines */}
          {ticks.map((t, i) => (
            <div
              key={t}
              aria-hidden
              className={cn("absolute inset-x-0 border-t", i === ticks.length - 1 ? "border-border" : "border-dashed border-border/60")}
              style={{ top: `${(i / (ticks.length - 1)) * 100}%` }}
            />
          ))}

          {/* Columns: the hit target is the full column height, wider than the mark. */}
          <div className="absolute inset-0 flex items-end gap-[2px]" aria-hidden>
            {data.map((d, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                className="group flex h-full min-w-0 flex-1 cursor-default items-end justify-center"
              >
                <span
                  className={cn(
                    "w-full max-w-6 rounded-t-[4px] bg-[var(--chart-bar)] transition-opacity",
                    active !== null && active !== i && "opacity-40",
                  )}
                  style={{ height: d.value ? `max(${(d.value / max) * 100}%, 3px)` : 0 }}
                />
              </button>
            ))}
          </div>

          {/* Tooltip */}
          {shown && active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap shadow-md"
              style={{ left: `clamp(3.5rem, ${((active + 0.5) / data.length) * 100}%, calc(100% - 3.5rem))` }}
            >
              <div className="text-muted-foreground">{shown.tooltip}</div>
              <div className="font-semibold tabular-nums">
                {shown.value} {shown.value === 1 ? unit[0] : unit[1]}
              </div>
            </div>
          )}
        </div>

        {/* X axis */}
        <div />
        <div className="flex gap-[2px] pt-1.5 text-[10px] text-muted-foreground" aria-hidden>
          {data.map((d, i) => (
            <span key={i} className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap">
              {i % every === 0 ? d.label : ""}
            </span>
          ))}
        </div>
      </div>

      <table className="sr-only">
        <caption>
          {total} {total === 1 ? unit[0] : unit[1]} in total
        </caption>
        <thead>
          <tr>
            <th>Period</th>
            <th>Count</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <td>{d.tooltip}</td>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
