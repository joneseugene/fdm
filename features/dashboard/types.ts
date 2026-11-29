import type { Role, UserStatus } from "@/config/access";
import type { SectionKey } from "@/features/content/schemas";
import type { ActivityAction } from "@/server/activity-actions";
import type { Period } from "./periods";

/** A number for the period and the same stretch of time before it. */
export type Trend = { value: number; previous: number };

export type AdminKpis = {
  kind: "admin";
  messages: Trend;
  unread: number;
  published: Trend;
  changes: Trend;
  inReview: number;
  /** Team members who signed in during the period. */
  activeTeam: number;
  teamSize: number;
  invited: number;
  blocked: number;
};

export type EditorKpis = {
  kind: "editor";
  drafts: Trend;
  submitted: Trend;
  published: Trend;
  returned: Trend;
  sections: number;
  waiting: number;
};

export type SeriesPoint = { label: string; tooltip: string; messages: number; changes: number };

export type SectionStatus = "live" | "draft" | "in_review" | "returned";
export type SectionRow = {
  key: SectionKey;
  label: string;
  status: SectionStatus;
  reviewNote: string | null;
  draftBy: string | null;
  draftAt: string | null;
  publishedAt: string | null;
  publishedBy: string | null;
  /** Content changes during the period. */
  edits: number;
};

export type TeamRow = {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: Role;
  duty: string | null;
  status: UserStatus;
  lastLoginAt: string | null;
  signIns: number;
  changes: number;
  published: number;
};

export type FeedItem = {
  id: string;
  at: string;
  action: ActivityAction;
  actorName: string;
  actorInitials: string;
  section: string | null;
  sectionKey: SectionKey | null;
  subjectName: string | null;
  note: string | null;
  role: Role | null;
};

export type DashboardData = {
  period: Period;
  from: string;
  to: string;
  kpis: AdminKpis | EditorKpis;
  series: SeriesPoint[];
  sections: SectionRow[];
  team: TeamRow[] | null;
  feed: FeedItem[];
  recentMessages: Array<{ id: string; name: string; message: string; at: string }> | null;
};
