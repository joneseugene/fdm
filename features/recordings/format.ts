import type { Recording } from "@/features/content/schemas";

/** Newest service first; same day keeps the editor's order. */
export const sortRecordings = (items: Recording[]) =>
  items
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.date.localeCompare(a.r.date) || a.i - b.i)
    .map(({ r }) => r);

const at = (day: string) => new Date(`${day}T12:00:00Z`);

/** "Sunday 4 January 2027" */
export const longDate = (day: string) =>
  at(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "4 Jan 2027" */
export const shortDate = (day: string) =>
  at(day).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "January 2027" */
export const monthLabel = (day: string) =>
  at(day).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

export const PAST_SERVICES_PATH = "/past-services";
