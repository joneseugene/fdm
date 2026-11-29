/** Everything the dashboards report on. Client-safe. Messages are counted from contact_messages. */
export const ACTIVITY_ACTIONS = [
  "auth.signed_in",
  "auth.password_reset",
  "auth.password_changed",
  "user.invited",
  "user.invite_resent",
  "user.joined",
  "user.updated",
  "user.blocked",
  "user.unblocked",
  "user.removed",
  "content.draft_saved",
  "content.submitted",
  "content.published",
  "content.returned",
  "content.discarded",
  "content.reset",
] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];
