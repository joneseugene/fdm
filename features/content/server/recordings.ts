import "server-only";

import { isSingleVideo, toVideoEmbed } from "@/lib/embed";
import { logger } from "@/server/core/logger";
import { check, db } from "@/server/db";
import { SECTION_SCHEMAS, type Recording, type SectionData } from "../schemas";
import { getSectionForEdit, saveSection } from "./service";
import { videoTitle } from "./video";

/**
 * Past services. When a publisher replaces the live link, the video it
 * pointed to is filed under Past services, so last week's service stays on
 * the website. Only single videos are filed: a channel or Page link keeps
 * showing whatever is live, so there's nothing to keep.
 */

/** Two links to the same video (however they were written). */
const sameVideo = (a: string, b: string) => {
  const x = toVideoEmbed(a)?.src;
  return Boolean(x) && x === toVideoEmbed(b)?.src;
};

/** "2027-01-04" in the church's time zone (The Gambia is UTC all year). */
const isoDay = (when: Date) => when.toISOString().slice(0, 10);

const weekday = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

/**
 * Call after the live section is published. `previous` is what was live
 * before; `publishedAt` is when that link went up (about when the service
 * was streamed). Best effort: a failure here never stops the publish.
 */
export async function archivePreviousLive(
  previous: { videoUrl: string; publishedAt: string | null },
  next: { videoUrl: string },
  userId: string,
) {
  const url = previous.videoUrl.trim();
  if (!url || !isSingleVideo(url) || sameVideo(url, next.videoUrl)) return;

  try {
    const { data } = await getSectionForEdit("recordings");
    if (!data.autoArchive || data.items.some((r) => sameVideo(r.videoUrl, url))) return;

    const date = isoDay(previous.publishedAt ? new Date(previous.publishedAt) : new Date());
    const recording: Recording = {
      title: (await videoTitle(url).catch(() => null))?.slice(0, 140) || `${weekday(date)} Service`,
      date,
      videoUrl: url,
      speaker: "",
      desc: "",
    };

    await saveSection("recordings", { ...data, items: [recording, ...data.items] }, userId);
    await addToDraft(recording);
  } catch (error) {
    logger.error("Couldn't file the previous live video under Past services", { message: (error as Error)?.message });
  }
}

/** An open Past services draft gets the new recording too, so publishing it later doesn't drop it. */
async function addToDraft(recording: Recording) {
  const row = check(
    await db().from("section_drafts").select("data").eq("key", "recordings").maybeSingle<{ data: unknown }>(),
  );
  if (!row) return;
  const parsed = SECTION_SCHEMAS.recordings.safeParse(row.data);
  if (!parsed.success) return;
  const draft = parsed.data as SectionData<"recordings">;
  if (draft.items.some((r) => sameVideo(r.videoUrl, recording.videoUrl))) return;
  check(
    await db()
      .from("section_drafts")
      .update({ data: { ...draft, items: [recording, ...draft.items] } })
      .eq("key", "recordings"),
  );
}
