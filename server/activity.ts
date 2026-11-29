import "server-only";

import { logger } from "@/server/core/logger";
import { db } from "@/server/db";
import type { ActivityAction } from "./activity-actions";

export type { ActivityAction } from "./activity-actions";

type Entry = {
  actorId: string | null;
  action: ActivityAction;
  section?: string;
  subjectId?: string;
  meta?: Record<string, unknown>;
};

/**
 * Record an event for the dashboards. Never throws: losing a log line must
 * not break the thing that was logged.
 */
export async function recordActivity(entry: Entry): Promise<void> {
  try {
    const { error } = await db()
      .from("activity_log")
      .insert({
        actor_id: entry.actorId,
        action: entry.action,
        section: entry.section ?? null,
        subject_id: entry.subjectId ?? null,
        meta: entry.meta ?? {},
      });
    if (error) throw error;
  } catch (error) {
    logger.warn("Activity not recorded", { action: entry.action, message: (error as Error)?.message });
  }
}
