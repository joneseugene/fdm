"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FilePen,
  KeyRound,
  LogIn,
  MailPlus,
  RotateCcw,
  Send,
  ShieldOff,
  ShieldCheck,
  Trash2,
  Undo2,
  UserCog,
  UserMinus,
  UserPlus,
  type LucideIcon,
} from "lucide-react";

import { TimeAgo } from "@/components/admin/time-ago";
import { ROLE_LABELS } from "@/config/access";
import { routes } from "@/config/routes";
import type { ActivityAction } from "@/server/activity-actions";
import { cn } from "@/utils/twMerge";
import type { FeedItem } from "../types";

const ICONS: Record<ActivityAction, LucideIcon> = {
  "auth.signed_in": LogIn,
  "auth.password_reset": KeyRound,
  "auth.password_changed": KeyRound,
  "user.invited": UserPlus,
  "user.invite_resent": MailPlus,
  "user.joined": CheckCircle2,
  "user.updated": UserCog,
  "user.blocked": ShieldOff,
  "user.unblocked": ShieldCheck,
  "user.removed": UserMinus,
  "content.draft_saved": FilePen,
  "content.submitted": Send,
  "content.published": CheckCircle2,
  "content.returned": Undo2,
  "content.discarded": Trash2,
  "content.reset": RotateCcw,
};

/** "Sarah published Hero", "You invited John as Content Manager" … */
function sentence(item: FeedItem): React.ReactNode {
  const who = <strong className="font-semibold">{item.actorName}</strong>;
  const section = item.section && <strong className="font-medium">{item.section}</strong>;
  const subject = item.subjectName && <strong className="font-medium">{item.subjectName}</strong>;
  const asRole = item.role ? ` as ${ROLE_LABELS[item.role]}` : "";
  switch (item.action) {
    case "auth.signed_in":
      return <>{who} signed in</>;
    case "auth.password_reset":
      return <>{who} reset their password</>;
    case "auth.password_changed":
      return <>{who} changed their password</>;
    case "user.invited":
      return item.actorName === "Someone" ? <>{subject ?? "Someone"} was added{asRole}</> : <>{who} invited {subject ?? "someone"}{asRole}</>;
    case "user.invite_resent":
      return <>{who} resent the invitation to {subject ?? "someone"}</>;
    case "user.joined":
      return <>{who} accepted the invitation and joined</>;
    case "user.updated":
      return <>{who} updated {subject ?? "an account"}{item.role ? ` (now ${ROLE_LABELS[item.role]})` : ""}</>;
    case "user.blocked":
      return <>{who} blocked {subject ?? "an account"}</>;
    case "user.unblocked":
      return <>{who} unblocked {subject ?? "an account"}</>;
    case "user.removed":
      return <>{who} removed {subject ?? "an account"}</>;
    case "content.draft_saved":
      return <>{who} saved a draft of {section}</>;
    case "content.submitted":
      return <>{who} sent {section} for review</>;
    case "content.published":
      return subject ? <>{who} published {section} by {subject}</> : <>{who} published {section}</>;
    case "content.returned":
      return <>{who} sent {section} back{item.subjectName ? <> to {subject}</> : null}</>;
    case "content.discarded":
      return <>{who} discarded the draft of {section}</>;
    case "content.reset":
      return <>{who} restored {section} to the original</>;
  }
}

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "content", label: "Content", test: (a: ActivityAction) => a.startsWith("content.") },
  { id: "team", label: "Team", test: (a: ActivityAction) => a.startsWith("user.") },
  { id: "auth", label: "Sign-ins", test: (a: ActivityAction) => a.startsWith("auth.") },
] as const;

const TONE: Partial<Record<ActivityAction, string>> = {
  "content.published": "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  "content.submitted": "bg-primary/20 text-foreground",
  "content.returned": "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  "user.blocked": "bg-destructive/10 text-destructive",
  "user.removed": "bg-destructive/10 text-destructive",
};

/** What happened during the period, newest first, filterable by kind. */
export function ActivityFeed({ items, showTeamFilters }: { items: FeedItem[]; showTeamFilters: boolean }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [limit, setLimit] = useState(8);
  const filters = showTeamFilters ? FILTERS : FILTERS.filter((f) => f.id !== "team");
  const test = FILTERS.find((f) => f.id === filter)!.test;
  const list = items.filter((i) => test(i.action));

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Show">
        {filters.map((f) => {
          const n = items.filter((i) => f.test(i.action)).length;
          return (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={filter === f.id}
              onClick={() => {
                setFilter(f.id);
                setLimit(8);
              }}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                filter === f.id ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label} <span className="tabular-nums opacity-70">{n}</span>
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          Nothing happened in this period.
        </p>
      ) : (
        <ol className="relative grid gap-0.5">
          {list.slice(0, limit).map((item, i) => {
            const Icon = ICONS[item.action];
            const last = i === Math.min(limit, list.length) - 1;
            const row = (
              <div className="flex gap-3 rounded-xl p-2 transition-colors hover:bg-muted/50">
                <div className="relative flex flex-col items-center">
                  <span
                    className={cn(
                      "z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
                      TONE[item.action],
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {!last && <span aria-hidden className="absolute top-9 -bottom-3 w-px bg-border" />}
                </div>
                <div className="min-w-0 flex-1 pt-1">
                  <p className="text-sm leading-snug">{sentence(item)}</p>
                  {item.note && (
                    <p className="mt-1 line-clamp-2 rounded-md bg-muted/60 px-2 py-1 text-xs text-muted-foreground">
                      “{item.note}”
                    </p>
                  )}
                  <TimeAgo date={item.at} className="text-xs text-muted-foreground" />
                </div>
              </div>
            );
            return (
              <li key={item.id}>
                {item.sectionKey ? (
                  <Link href={routes.section(item.sectionKey)} className="block rounded-xl">
                    {row}
                  </Link>
                ) : (
                  row
                )}
              </li>
            );
          })}
        </ol>
      )}

      {list.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + 12)}
          className="justify-self-center rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          Show more ({list.length - limit})
        </button>
      )}
    </div>
  );
}
