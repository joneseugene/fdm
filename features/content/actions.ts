"use server";

import { after } from "next/server";
import { z } from "zod";

import { assertPublish, assertSection } from "@/server/auth/session";
import { defineAction } from "@/server/core/action";
import { logger } from "@/server/core/logger";
import { serverEnv } from "@/server/env";
import { reviewNoteSchema, SECTION_KEYS, type ImageAsset } from "./schemas";
import { DEVICE_SIZES } from "@/lib/images";
import { recordActivity } from "@/server/activity";
import { deleteDraft, draftAuthor, returnDraft, saveDraft } from "./server/drafts";
import { archivePreviousLive } from "./server/recordings";
import { getSectionForEdit, resetSection, saveSection } from "./server/service";
import { checkVideoLink, resolveLiveLink, resolveRecordingLinks } from "./server/video";

/**
 * Editing a section:
 *   save draft       anyone with access — nothing changes on the website
 *   send for review  anyone with access — publishers are emailed
 *   publish          Super/Church Admins, and Content Managers allowed to publish
 *   send back        publishers, on a draft that's in review
 */

const sectionKey = z.enum(SECTION_KEYS as [string, ...string[]]).transform((k) => k as (typeof SECTION_KEYS)[number]);
const sectionInput = z.object({ key: sectionKey, data: z.unknown() });

/** Section data as it will be stored: a pasted Facebook share link becomes the video link. */
const prepare = (key: string, data: unknown) =>
  key === "live" ? resolveLiveLink(data) : key === "recordings" ? resolveRecordingLinks(data) : Promise.resolve(data);

export const saveDraftAction = defineAction({
  permissions: ["content.edit"],
  input: sectionInput,
  handler: async ({ key, data }) => {
    const user = await assertSection(key);
    await saveDraft(key, await prepare(key, data), user.id, false);
  },
  refresh: true,
});

export const submitForReviewAction = defineAction({
  permissions: ["content.edit"],
  input: sectionInput,
  handler: async ({ key, data }) => {
    const user = await assertSection(key);
    await saveDraft(key, await prepare(key, data), user.id, true);
  },
  refresh: true,
});

export const publishSectionAction = defineAction({
  permissions: ["content.edit"],
  input: sectionInput,
  handler: async ({ key, data }) => {
    const user = await assertPublish(key);
    // Whose draft (if any) this puts live, so their dashboard counts it.
    const authorId = await draftAuthor(key).catch(() => null);
    // What was live before, so a replaced video is kept under Past services.
    const before = key === "live" ? await getSectionForEdit("live").catch(() => null) : null;
    const saved = await saveSection(key, await prepare(key, data), user.id);
    await deleteDraft(key);
    await recordActivity({ actorId: user.id, action: "content.published", section: key, subjectId: authorId ?? undefined });
    if (before) {
      await archivePreviousLive(
        { videoUrl: before.data.videoUrl, publishedAt: before.updatedAt },
        saved as { videoUrl: string },
        user.id,
      );
    }
    if (key === "hero") after(() => warmImage((saved as { image: ImageAsset }).image.src));
  },
  refresh: true,
});

export const discardDraftAction = defineAction({
  permissions: ["content.edit"],
  input: z.object({ key: sectionKey }),
  handler: async ({ key }) => {
    const user = await assertSection(key);
    await deleteDraft(key);
    await recordActivity({ actorId: user.id, action: "content.discarded", section: key });
  },
  refresh: true,
});

export const returnDraftAction = defineAction({
  permissions: ["content.edit"],
  input: z.object({ key: sectionKey, note: reviewNoteSchema }),
  handler: async ({ key, note }) => {
    const user = await assertPublish(key);
    await returnDraft(key, note, user.id);
  },
  refresh: true,
});

/** Back to the website's original content. Goes live, so publishers only. */
export const resetSectionAction = defineAction({
  permissions: ["content.edit"],
  input: z.object({ key: sectionKey }),
  handler: async ({ key }) => {
    const user = await assertPublish(key);
    await resetSection(key);
    await recordActivity({ actorId: user.id, action: "content.reset", section: key });
  },
  refresh: true,
});

/** "Test link" on the live service form. Read-only: nothing is saved. */
export const checkVideoLinkAction = defineAction({
  permissions: ["content.edit"],
  input: z.object({
    url: z.string().trim().min(1, "Paste a link first").max(2000),
    section: z.enum(["live", "recordings"]).default("live"),
  }),
  handler: async ({ url, section }) => {
    await assertSection(section);
    return checkVideoLink(url);
  },
});

/**
 * Ask the image optimizer for the hero at common screen widths right after
 * it changes, so its resized copies are already cached when visitors arrive.
 * Best effort: failures only mean the first visitor waits a little.
 */
async function warmImage(src: string) {
  await Promise.all(
    DEVICE_SIZES.map(async (w) => {
      const url = new URL("/_next/image", serverEnv.APP_URL);
      url.searchParams.set("url", src);
      url.searchParams.set("w", String(w));
      url.searchParams.set("q", "75");
      try {
        const res = await fetch(url, { headers: { Accept: "image/avif,image/webp,*/*" } });
        await res.arrayBuffer();
      } catch (error) {
        logger.debug("Hero warm-up failed", { w, message: (error as Error)?.message });
      }
    }),
  );
}
