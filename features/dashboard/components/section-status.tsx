import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { TimeAgo } from "@/components/admin/time-ago";
import { routes } from "@/config/routes";
import { SECTION_ICONS } from "@/features/content/section-icons";
import { cn } from "@/utils/twMerge";
import type { SectionRow, SectionStatus } from "../types";

const STATUS: Record<SectionStatus, { label: string; className: string; rank: number }> = {
  in_review: { label: "In review", className: "bg-primary/25 text-foreground", rank: 0 },
  returned: { label: "Changes requested", className: "bg-amber-500/15 text-amber-800 dark:text-amber-300", rank: 1 },
  draft: { label: "Draft", className: "bg-muted text-foreground", rank: 2 },
  live: { label: "Live", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", rank: 3 },
};

/** Every section this person can edit: what's live, what's waiting, and how busy it was this period. */
export function SectionStatusList({ sections }: { sections: SectionRow[] }) {
  const sorted = [...sections].sort(
    (a, b) => STATUS[a.status].rank - STATUS[b.status].rank || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""),
  );
  return (
    <ul className="grid gap-1">
      {sorted.map((s) => {
        const Icon = SECTION_ICONS[s.key];
        const status = STATUS[s.status];
        return (
          <li key={s.key}>
            <Link
              href={routes.section(s.key)}
              className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted/50"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border bg-card">
                <Icon className="size-4 text-muted-foreground" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-sm font-medium">{s.label}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", status.className)}>{status.label}</span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {s.status !== "live" && s.draftAt ? (
                    <>
                      {s.status === "in_review" ? "Sent" : "Edited"} by {s.draftBy ?? "someone"} · <TimeAgo date={s.draftAt} />
                    </>
                  ) : s.publishedAt ? (
                    <>
                      Published <TimeAgo date={s.publishedAt} />
                      {s.publishedBy && <> by {s.publishedBy}</>}
                    </>
                  ) : (
                    "Original content — never edited"
                  )}
                </p>
                {s.status === "returned" && s.reviewNote && (
                  <p className="mt-1 line-clamp-1 text-xs text-amber-800 dark:text-amber-300">“{s.reviewNote}”</p>
                )}
              </div>
              {s.edits > 0 && (
                <span
                  className="hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums sm:inline"
                  title="Changes in this period"
                >
                  {s.edits} {s.edits === 1 ? "change" : "changes"}
                </span>
              )}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
