"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import type { ImageAsset, Recording } from "@/features/content/schemas";
import { cn } from "@/utils/twMerge";
import { monthLabel } from "../format";
import { RecordingGrid } from "./recording-grid";

const PAGE = 12;

/** Every past service: search by title, preacher or month, filter by year. */
export function RecordingBrowser({ recordings, poster }: { recordings: Recording[]; poster: ImageAsset }) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);
  const q = useDeferredValue(query.trim().toLowerCase());

  const years = useMemo(() => [...new Set(recordings.map((r) => r.date.slice(0, 4)))], [recordings]);
  const matches = useMemo(
    () =>
      recordings.filter(
        (r) =>
          (!year || r.date.startsWith(year)) &&
          (!q || [r.title, r.speaker, r.desc, monthLabel(r.date), r.date].join(" ").toLowerCase().includes(q)),
      ),
    [recordings, year, q],
  );

  const reset = (next: () => void) => {
    next();
    setShown(PAGE);
  };

  return (
    <div className="grid gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative w-full sm:max-w-sm">
          <span className="sr-only">Search past services</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => reset(() => setQuery(e.target.value))}
            placeholder="Search by title, preacher or month"
            className="h-11 w-full rounded-full border border-border bg-card pl-11 pr-10 text-sm shadow-soft outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => reset(() => setQuery(""))}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </label>

        {years.length > 1 && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by year">
            {[null, ...years].map((y) => (
              <button
                key={y ?? "all"}
                type="button"
                onClick={() => reset(() => setYear(y))}
                aria-pressed={year === y}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  year === y
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {y ?? "All"}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {matches.length === recordings.length
          ? `${recordings.length} ${recordings.length === 1 ? "service" : "services"}`
          : `${matches.length} of ${recordings.length} services`}
      </p>

      {matches.length ? (
        <RecordingGrid recordings={matches.slice(0, shown)} poster={poster} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No services match your search.
        </div>
      )}

      {matches.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="mx-auto rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-soft transition-colors hover:border-primary/40"
        >
          Show more ({matches.length - shown} left)
        </button>
      )}
    </div>
  );
}
