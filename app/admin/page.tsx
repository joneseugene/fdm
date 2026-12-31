import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FilePen,
  Inbox,
  LayoutGrid,
  PencilLine,
  Send,
  Undo2,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/admin/page-header";
import { TimeAgo } from "@/components/admin/time-ago";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { can, ROLE_LABELS } from "@/config/access";
import { routes } from "@/config/routes";
import { ActivityFeed } from "@/features/dashboard/components/activity-feed";
import { BarChart } from "@/features/dashboard/components/bar-chart";
import { PeriodFilter } from "@/features/dashboard/components/period-filter";
import { SectionStatusList } from "@/features/dashboard/components/section-status";
import { StatCard } from "@/features/dashboard/components/stat-card";
import { TeamTable } from "@/features/dashboard/components/team-table";
import { parsePeriod, PERIOD_LABELS } from "@/features/dashboard/periods";
import { getDashboard } from "@/features/dashboard/server/service";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Dashboard" };

const greeting = () => {
  const h = new Date().getUTCHours(); // HQ is on UTC
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const dateRange = (from: string, to: string) => {
  const f = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
  const sameDay = f(from, { dateStyle: "medium" }) === f(to, { dateStyle: "medium" });
  return sameDay ? f(to, { weekday: "long", day: "numeric", month: "long" }) : `${f(from, { day: "numeric", month: "short", year: "numeric" })} – ${f(to, { day: "numeric", month: "short", year: "numeric" })}`;
};

function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  action?: { href: string; label: string };
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0 p-4 pb-2 sm:p-6 sm:pb-3">
        <div className="grid gap-1">
          <CardTitle className="text-base">{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {action && (
          <Link
            href={action.href}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {action.label} <ArrowRight className="size-3.5" />
          </Link>
        )}
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">{children}</CardContent>
    </Card>
  );
}

/**
 * The dashboard, by role:
 *  - Super Admin / Church Admin: oversight of messages, content and the team.
 *  - Content Manager: their own work and the sections assigned to them.
 * Everything is for the chosen period (?period=today|7d|30d|90d|12m).
 */
export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const user = await requireUser();
  const period = parsePeriod((await searchParams).period);
  const data = await getDashboard(user, period);
  const labels = PERIOD_LABELS[period];
  const k = data.kpis;
  const inPeriod = period === "today" ? "today" : `in the ${labels.long.toLowerCase()}`;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.firstName}`}
        description={
          k.kind === "admin"
            ? `${ROLE_LABELS[user.role]}: an overview of the website, messages and your team.`
            : `${ROLE_LABELS[user.role]}: your work and the sections assigned to you.`
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{labels.long}</span>{" "}
          <span className="ml-1">({dateRange(data.from, data.to)})</span>
        </p>
        <PeriodFilter value={period} />
      </div>

      <div className="dashboard-body grid grid-cols-1 gap-4 sm:gap-6">
        {/* ---------- Headline numbers ---------- */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {k.kind === "admin" ? (
            <>
              <StatCard
                icon={Inbox}
                label="Messages received"
                value={k.messages.value}
                trend={k.messages}
                previousLabel={labels.previous}
                href={routes.messages}
              />
              <StatCard
                icon={ClipboardCheck}
                label="Waiting for review"
                value={k.inReview}
                hint={k.inReview ? "Open to publish or send back" : "Nothing waiting"}
                href={k.inReview ? routes.content : undefined}
                tone={k.inReview ? "attention" : "default"}
              />
              <StatCard
                icon={CheckCircle2}
                label="Changes published"
                value={k.published.value}
                trend={k.published}
                previousLabel={labels.previous}
              />
              {can(user, "users.manage") ? (
                <StatCard
                  icon={Users}
                  label="Active team"
                  value={`${k.activeTeam}/${k.teamSize}`}
                  hint={
                    [k.invited && `${k.invited} invited`, k.blocked && `${k.blocked} blocked`].filter(Boolean).join(", ") ||
                    `Signed in ${period === "today" ? "today" : "this period"}`
                  }
                  href={routes.users}
                />
              ) : (
                <StatCard
                  icon={Inbox}
                  label="Unread messages"
                  value={k.unread}
                  hint="All time"
                  href={routes.messages}
                  tone={k.unread ? "attention" : "default"}
                />
              )}
            </>
          ) : (
            <>
              <StatCard icon={FilePen} label="Drafts saved" value={k.drafts.value} trend={k.drafts} previousLabel={labels.previous} />
              <StatCard icon={Send} label="Sent for review" value={k.submitted.value} trend={k.submitted} previousLabel={labels.previous} />
              <StatCard
                icon={CheckCircle2}
                label="Your work published"
                value={k.published.value}
                trend={k.published}
                previousLabel={labels.previous}
              />
              <StatCard
                icon={k.returned.value ? Undo2 : LayoutGrid}
                label={k.returned.value ? "Sent back to you" : "Your sections"}
                value={k.returned.value || k.sections}
                hint={k.returned.value ? "See the notes below" : k.waiting ? `${k.waiting} waiting for review` : "Assigned to you"}
                href={routes.content}
                tone={k.returned.value ? "attention" : "default"}
              />
            </>
          )}
        </div>

        {/* ---------- Trends ---------- */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
          {data.recentMessages && (
            <Panel
              title="Messages received"
              description={`${k.kind === "admin" ? k.messages.value : 0} ${inPeriod}, ${k.kind === "admin" ? k.unread : 0} unread overall`}
            >
              <BarChart data={data.series.map((s) => ({ ...s, value: s.messages }))} unit={["message", "messages"]} />
            </Panel>
          )}
          <Panel
            title={k.kind === "admin" ? "Content changes" : "Your content changes"}
            description={`Drafts, reviews and publishes ${inPeriod}`}
            className={data.recentMessages ? undefined : "lg:col-span-2"}
          >
            <BarChart data={data.series.map((s) => ({ ...s, value: s.changes }))} unit={["change", "changes"]} />
          </Panel>
        </div>

        {/* ---------- Sections and activity ---------- */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-5">
          <Panel
            title={k.kind === "admin" ? "Website sections" : "Your sections"}
            description="Waiting items first. Open one to edit it."
            action={{ href: routes.content, label: "All" }}
            className="lg:col-span-3"
          >
            <SectionStatusList sections={data.sections} />
          </Panel>
          <div className="grid grid-cols-1 content-start gap-4 sm:gap-6 lg:col-span-2">
            <Panel title="Activity" description={`Who did what ${inPeriod}`}>
              <ActivityFeed items={data.feed} showTeamFilters={k.kind === "admin"} />
            </Panel>
            {data.recentMessages && data.recentMessages.length > 0 && (
              <Panel title="Unread messages" action={{ href: routes.messages, label: "Inbox" }}>
                <ul className="grid gap-1">
                  {data.recentMessages.map((m) => (
                    <li key={m.id}>
                      <Link href={routes.messages} className="flex gap-3 rounded-xl p-2 transition-colors hover:bg-muted/50">
                        <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-sm font-semibold">{m.name}</span>
                            <TimeAgo date={m.at} className="shrink-0 text-xs text-muted-foreground" />
                          </div>
                          <p className="line-clamp-1 text-sm text-muted-foreground">{m.message}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </div>

        {/* ---------- Team ---------- */}
        {data.team && (
          <Panel
            title={user.role === "super_admin" ? "Team" : "Content Managers"}
            description={`Sign-ins, edits and publishes ${inPeriod}`}
            action={{ href: routes.users, label: "Manage" }}
          >
            <TeamTable rows={data.team} periodLabel={period === "today" ? "today" : "this period"} />
          </Panel>
        )}

        {k.kind === "editor" && k.sections === 0 && (
          <Card className="grid justify-items-center gap-2 px-6 py-12 text-center">
            <PencilLine className="size-8 text-muted-foreground" aria-hidden />
            <p className="font-medium">No sections assigned yet</p>
            <p className="text-sm text-muted-foreground">Ask an admin to give you access to the parts of the website you&apos;ll edit.</p>
          </Card>
        )}
      </div>
    </>
  );
}
