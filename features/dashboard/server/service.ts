import "server-only";

import { can, canEditSection, MANAGEABLE_ROLES, type CurrentUser, type Role, type UserStatus } from "@/config/access";
import { ADMIN_SECTION_ORDER, SECTION_META, type SectionKey } from "@/features/content/schemas";
import type { ActivityAction } from "@/server/activity";
import { db, rows } from "@/server/db";
import { periodRange, type Period } from "../periods";
import type { DashboardData, FeedItem, SectionRow, TeamRow } from "../types";

/**
 * Everything the dashboard shows, scoped to who is looking:
 *  - Super Admin: the whole site and every account.
 *  - Church Admin: all content and messages; the Content Managers they manage.
 *  - Content Manager: their own work and the sections assigned to them.
 *
 * Volumes are small (a church website), so rows for the period and the one
 * before it are fetched once and counted here.
 */

type ActivityRow = {
  id: string;
  created_at: string;
  actor_id: string | null;
  action: ActivityAction;
  section: SectionKey | null;
  subject_id: string | null;
  meta: Record<string, unknown> | null;
};
type UserRow = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  other_name: string | null;
  church_role: string | null;
  role: Role;
  status: UserStatus;
  last_login_at: string | null;
  deleted_at: string | null;
};
type MessageRow = { id: string; name: string; message: string; read_at: string | null; created_at: string };
type SectionDbRow = { key: SectionKey; updated_at: string; updated_by: string | null };
type DraftDbRow = {
  key: SectionKey;
  status: "draft" | "in_review";
  updated_at: string;
  updated_by: string | null;
  submitted_by: string | null;
  review_note: string | null;
};

const CONTENT_CHANGES: ActivityAction[] = ["content.draft_saved", "content.submitted", "content.published", "content.reset"];
const LIMIT = 10_000;

const nameOf = (u: UserRow | undefined) =>
  u ? [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email : null;
const initialsOf = (u: UserRow | undefined) =>
  u ? `${u.first_name?.[0] ?? ""}${u.last_name?.[0] ?? ""}`.toUpperCase() || u.email[0].toUpperCase() : "?";

const inRange = (iso: string, from: Date, to: Date) => {
  const t = new Date(iso).getTime();
  return t >= from.getTime() && t < to.getTime();
};

export async function getDashboard(user: CurrentUser, period: Period): Promise<DashboardData> {
  const range = periodRange(period);
  const { from, to, previousFrom, previousTo, buckets } = range;
  const isAdmin = user.role !== "content_manager";
  const showMessages = can(user, "messages.view");

  const [activity, users, messages, unread, sections, drafts, recentUnread] = await Promise.all([
    db()
      .from("activity_log")
      .select("id, created_at, actor_id, action, section, subject_id, meta")
      .gte("created_at", previousFrom.toISOString())
      .order("created_at", { ascending: false })
      .limit(LIMIT)
      .returns<ActivityRow[]>()
      .then(rows),
    db()
      .from("users")
      .select("id, email, first_name, last_name, other_name, church_role, role, status, last_login_at, deleted_at")
      .returns<UserRow[]>()
      .then(rows),
    showMessages
      ? db()
          .from("contact_messages")
          .select("id, name, message, read_at, created_at")
          .gte("created_at", previousFrom.toISOString())
          .order("created_at", { ascending: false })
          .limit(LIMIT)
          .returns<MessageRow[]>()
          .then(rows)
      : Promise.resolve([] as MessageRow[]),
    showMessages
      ? db()
          .from("contact_messages")
          .select("id", { count: "exact", head: true })
          .is("read_at", null)
          .then((r) => r.count ?? 0)
      : Promise.resolve(0),
    db().from("site_sections").select("key, updated_at, updated_by").returns<SectionDbRow[]>().then(rows),
    db()
      .from("section_drafts")
      .select("key, status, updated_at, updated_by, submitted_by, review_note")
      .returns<DraftDbRow[]>()
      .then(rows),
    showMessages
      ? db()
          .from("contact_messages")
          .select("id, name, message, read_at, created_at")
          .is("read_at", null)
          .order("created_at", { ascending: false })
          .limit(4)
          .returns<MessageRow[]>()
          .then(rows)
      : Promise.resolve([] as MessageRow[]),
  ]);

  const byId = new Map(users.map((u) => [u.id, u]));
  const mySections = ADMIN_SECTION_ORDER.filter((key) => canEditSection(user, key));
  const mine = new Set<string>(mySections);

  // ---------- Scope: what this person may see ----------
  const teamRoles = MANAGEABLE_ROLES[user.role];
  const team = users.filter((u) => !u.deleted_at && u.id !== user.id && teamRoles.includes(u.role));
  const teamIds = new Set(team.map((u) => u.id));

  const visible = (a: ActivityRow) => {
    if (user.role === "super_admin") return true;
    if (a.action.startsWith("content.")) {
      if (isAdmin) return true;
      return a.actor_id === user.id || a.subject_id === user.id || (a.section !== null && mine.has(a.section));
    }
    // Account and sign-in events: your own, and those of people you manage.
    const people = [a.actor_id, a.subject_id];
    return people.includes(user.id) || people.some((id) => id !== null && teamIds.has(id));
  };
  const scoped = activity.filter(visible);
  const current = scoped.filter((a) => inRange(a.created_at, from, to));
  const previous = scoped.filter((a) => inRange(a.created_at, previousFrom, previousTo));
  const count = (list: ActivityRow[], test: (a: ActivityRow) => boolean) => list.filter(test).length;
  const trend = (test: (a: ActivityRow) => boolean) => ({ value: count(current, test), previous: count(previous, test) });

  const mineTest = (a: ActivityRow) => a.actor_id === user.id;
  const myWorkPublished = (a: ActivityRow) =>
    a.action === "content.published" && (a.actor_id === user.id || a.subject_id === user.id);

  // ---------- Headline numbers ----------
  const messagesNow = messages.filter((m) => inRange(m.created_at, from, to));
  const messagesBefore = messages.filter((m) => inRange(m.created_at, previousFrom, previousTo));
  const inReview = drafts.filter((d) => d.status === "in_review" && (isAdmin || mine.has(d.key)));
  const signedIn = new Set(current.filter((a) => a.action === "auth.signed_in").map((a) => a.actor_id));

  const kpis: DashboardData["kpis"] = isAdmin
    ? {
        kind: "admin",
        messages: { value: messagesNow.length, previous: messagesBefore.length },
        unread,
        published: trend((a) => a.action === "content.published"),
        changes: trend((a) => CONTENT_CHANGES.includes(a.action)),
        inReview: inReview.length,
        activeTeam: team.filter((u) => u.status === "active" && signedIn.has(u.id)).length,
        teamSize: team.filter((u) => u.status === "active").length,
        invited: team.filter((u) => u.status === "invited").length,
        blocked: team.filter((u) => u.status === "blocked").length,
      }
    : {
        kind: "editor",
        drafts: trend((a) => mineTest(a) && a.action === "content.draft_saved"),
        submitted: trend((a) => mineTest(a) && a.action === "content.submitted"),
        published: trend(myWorkPublished),
        returned: trend((a) => a.action === "content.returned" && a.subject_id === user.id),
        sections: mySections.length,
        waiting: inReview.length,
      };

  // ---------- Charts ----------
  const series = buckets.map((b) => {
    const within = (iso: string) => inRange(iso, b.start, b.end);
    return {
      label: b.label,
      tooltip: b.tooltip,
      messages: messagesNow.filter((m) => within(m.created_at)).length,
      changes: current.filter(
        (a) => within(a.created_at) && CONTENT_CHANGES.includes(a.action) && (isAdmin || mineTest(a)),
      ).length,
    };
  });

  // ---------- Sections ----------
  const live = new Map(sections.map((s) => [s.key, s]));
  const draftByKey = new Map(drafts.map((d) => [d.key, d]));
  const sectionRows: SectionRow[] = mySections.map((key) => {
    const s = live.get(key);
    const d = draftByKey.get(key);
    const edits = current.filter((a) => a.section === key && CONTENT_CHANGES.includes(a.action)).length;
    return {
      key,
      label: SECTION_META[key].label,
      status: !d ? "live" : d.status === "in_review" ? "in_review" : d.review_note ? "returned" : "draft",
      reviewNote: d?.review_note ?? null,
      draftBy: d ? nameOf(byId.get(d.submitted_by ?? d.updated_by ?? "")) : null,
      draftAt: d?.updated_at ?? null,
      publishedAt: s?.updated_at ?? null,
      publishedBy: s ? nameOf(byId.get(s.updated_by ?? "")) : null,
      edits,
    };
  });

  // ---------- Team ----------
  const teamRows: TeamRow[] | null = isAdmin
    ? team
        .map((u) => ({
          id: u.id,
          name: nameOf(u) ?? u.email,
          initials: initialsOf(u),
          email: u.email,
          role: u.role,
          duty: u.church_role,
          status: u.status,
          lastLoginAt: u.last_login_at,
          signIns: current.filter((a) => a.action === "auth.signed_in" && a.actor_id === u.id).length,
          changes: current.filter((a) => CONTENT_CHANGES.includes(a.action) && a.actor_id === u.id).length,
          published: current.filter((a) => a.action === "content.published" && (a.actor_id === u.id || a.subject_id === u.id)).length,
        }))
        .sort((a, b) => b.changes - a.changes || (b.lastLoginAt ?? "").localeCompare(a.lastLoginAt ?? ""))
    : null;

  // ---------- Activity feed ----------
  const feed: FeedItem[] = current.slice(0, 40).map((a) => {
    const actor = a.actor_id ? byId.get(a.actor_id) : undefined;
    const subject = a.subject_id ? byId.get(a.subject_id) : undefined;
    return {
      id: a.id,
      at: a.created_at,
      action: a.action,
      actorName: a.actor_id === user.id ? "You" : (nameOf(actor) ?? (a.actor_id ? "A removed user" : "Someone")),
      actorInitials: actor ? initialsOf(actor) : "?",
      section: a.section ? (SECTION_META[a.section]?.label ?? a.section) : null,
      sectionKey: a.section,
      // Nobody needs "Sarah published Hero by Sarah".
      subjectName:
        a.subject_id && a.subject_id === a.actor_id && a.action !== "user.joined"
          ? null
          : a.subject_id === user.id
            ? "you"
            : (nameOf(subject) ?? (typeof a.meta?.name === "string" ? a.meta.name : null)),
      note: typeof a.meta?.note === "string" ? a.meta.note : null,
      role: typeof a.meta?.role === "string" ? (a.meta.role as Role) : typeof a.meta?.to === "string" ? (a.meta.to as Role) : null,
    };
  });

  return {
    period,
    from: from.toISOString(),
    to: to.toISOString(),
    kpis,
    series,
    sections: sectionRows,
    team: teamRows,
    feed,
    recentMessages: showMessages
      ? recentUnread.map((m) => ({ id: m.id, name: m.name, message: m.message, at: m.created_at }))
      : null,
  };
}
