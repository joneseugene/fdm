"use client";

import { DataView, type DataColumn } from "@/components/admin/data-view";
import { TimeAgo } from "@/components/admin/time-ago";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, type UserStatus } from "@/config/access";
import { cn } from "@/utils/twMerge";
import type { TeamRow } from "../types";

const STATUS: Record<UserStatus, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  active: { label: "Active", variant: "secondary" },
  invited: { label: "Invited", variant: "outline" },
  blocked: { label: "Blocked", variant: "destructive" },
};

function Person({ row }: { row: TeamRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold">
        {row.initials}
      </span>
      <div className="min-w-0">
        <div className="truncate font-medium">{row.name}</div>
        <div className="truncate text-xs text-muted-foreground">
          {ROLE_LABELS[row.role]}
          {row.duty && ` · ${row.duty}`}
        </div>
      </div>
    </div>
  );
}

const Num = ({ n }: { n: number }) => <span className={cn("tabular-nums", n === 0 && "text-muted-foreground")}>{n}</span>;

/** Who's on the team and how active each person was this period. */
export function TeamTable({ rows, periodLabel }: { rows: TeamRow[]; periodLabel: string }) {
  const columns: DataColumn<TeamRow>[] = [
    { id: "person", header: "Person", cell: (r) => <Person row={r} /> },
    { id: "status", header: "Status", cell: (r) => <Badge variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge> },
    {
      id: "last",
      header: "Last signed in",
      className: "whitespace-nowrap text-sm text-muted-foreground",
      cell: (r) => <TimeAgo date={r.lastLoginAt} fallback={r.status === "invited" ? "Not joined yet" : "Never"} />,
    },
    { id: "signins", header: "Sign-ins", className: "text-right", cell: (r) => <Num n={r.signIns} /> },
    { id: "changes", header: "Edits", className: "text-right", cell: (r) => <Num n={r.changes} /> },
    { id: "published", header: "Published", className: "text-right", cell: (r) => <Num n={r.published} /> },
  ];

  return (
    <DataView
      rows={rows}
      rowKey={(r) => r.id}
      noun={["person", "people"]}
      columns={columns}
      searchText={(r) => [r.name, r.email, r.duty ?? "", ROLE_LABELS[r.role]].join(" ")}
      searchPlaceholder="Search the team"
      filters={[
        {
          id: "status",
          label: "statuses",
          options: [
            { value: "active", label: "Active" },
            { value: "invited", label: "Invited" },
            { value: "blocked", label: "Blocked" },
          ],
          match: (r, v) => r.status === v,
        },
        {
          id: "activity",
          label: "activity",
          options: [
            { value: "active", label: `Active ${periodLabel.toLowerCase()}` },
            { value: "idle", label: `No activity ${periodLabel.toLowerCase()}` },
          ],
          match: (r, v) => (v === "active") === (r.signIns + r.changes > 0),
        },
      ]}
      empty={
        <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No one else on the team yet. Invite people under Admin users.
        </p>
      }
      card={(r) => (
        <div className="grid min-w-0 grid-cols-1 gap-3">
          <div className="flex items-start justify-between gap-2">
            <Person row={r} />
            <Badge variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge>
          </div>
          <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-2 text-center">
            {[
              ["Sign-ins", r.signIns],
              ["Edits", r.changes],
              ["Published", r.published],
            ].map(([label, n]) => (
              <div key={label}>
                <dt className="text-[11px] text-muted-foreground">{label}</dt>
                <dd className="text-sm font-semibold tabular-nums">{n}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">
            Last signed in <TimeAgo date={r.lastLoginAt} fallback={r.status === "invited" ? "— not joined yet" : "never"} />
          </p>
        </div>
      )}
    />
  );
}
