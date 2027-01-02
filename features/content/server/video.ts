import "server-only";

import { needsLookup, normalizeVideoUrl, toVideoEmbed, type VideoKind } from "@/lib/embed";
import { logger } from "@/server/core/logger";
import { AppError } from "@/server/core/errors";

/**
 * Checks a live service link for the admin's "Test link" button:
 *  - converts links that can't be embedded as they are (YouTube @handles,
 *    fb.watch and facebook.com/share short links) into ones that can;
 *  - confirms a YouTube video exists and allows embedding;
 *  - tells whether a YouTube channel is live right now.
 *
 * Only Facebook and YouTube hosts are ever fetched.
 */

export type VideoCheck = {
  /** The link to save (converted when `converted` is true). */
  url: string;
  converted: boolean;
  kind: VideoKind;
  title: string | null;
  /** YouTube channels only. */
  live: "live" | "upcoming" | "offline" | null;
  /** The link is valid but probably won't play for visitors. */
  warning?: string | null;
};

const HEADERS = {
  "Accept-Language": "en",
  // Skips YouTube's cookie-consent page for servers in the EU.
  Cookie: "SOCS=CAI",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
};
const ALLOWED_HOST = /(^|\.)(youtube\.com|facebook\.com|fb\.watch)$/i;

type Fetched = { ok: boolean; status: number; location: string | null; body: string };

/**
 * Facebook answers its own link-preview bot with the real address behind a
 * share link (a redirect, then the page's og:url); a browser gets a login wall.
 */
const FACEBOOK_BOT = { "Accept-Language": "en", "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)" };

/** Fetch and read the whole body under one time limit. */
async function get(url: string, init?: RequestInit & { as?: "browser" | "facebook-bot" }): Promise<Fetched> {
  const host = new URL(url).hostname;
  if (!ALLOWED_HOST.test(host)) throw AppError.validation("Use a Facebook or YouTube link.");
  const headers = init?.as === "facebook-bot" ? FACEBOOK_BOT : HEADERS;
  try {
    const res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(20_000), cache: "no-store" });
    const body = res.status >= 300 && res.status < 400 ? "" : await res.text();
    return { ok: res.ok, status: res.status, location: res.headers.get("location"), body };
  } catch (error) {
    logger.warn("Video link check failed", { host, message: (error as Error)?.message });
    throw AppError.validation(`Couldn't reach ${host.replace(/^www\./, "")}. Check your connection and try again.`);
  }
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const metaTitle = (html: string) => {
  const t = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
  return t ? decode(t) : null;
};

/** youtube.com/@handle, /c/name, /user/name → youtube.com/channel/UC… */
async function resolveYouTubeChannel(url: string): Promise<string> {
  const res = await get(url);
  const html = res.body;
  const id =
    html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/)?.[1] ??
    html.match(/"externalId":"(UC[\w-]{22})"/)?.[1];
  if (!res.ok || !id) throw AppError.validation("We couldn't find that YouTube channel. Check the link and try again.");
  return `https://www.youtube.com/channel/${id}`;
}

const isVideoLink = (url: string) => toVideoEmbed(url)?.kind === "facebook-video";

/**
 * A Facebook share link (facebook.com/share/v/…, /share/r/…, fb.watch/…) →
 * the video's own link, which Facebook's player accepts. Share links lead to
 * the post (story.php?story_fbid=…); the post page names the video in its
 * og:url, and a video post's id is the video's id, as a last resort.
 */
async function resolveFacebookShortLink(url: string): Promise<string> {
  let current = url;
  let storyId: string | null = null;

  for (let hop = 0; hop < 5; hop++) {
    const res = await get(current, { redirect: "manual", as: "facebook-bot" });
    if (res.location) {
      current = new URL(res.location, current).toString();
      storyId ??= new URL(current).searchParams.get("story_fbid");
      if (isVideoLink(current)) return cleanFacebookLink(current);
      continue;
    }
    const og = res.body.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
    if (og && isVideoLink(decode(og))) return cleanFacebookLink(decode(og));
    break;
  }

  if (storyId && /^\d+$/.test(storyId)) {
    const candidate = `https://www.facebook.com/watch/?v=${storyId}`;
    const player = await get(toVideoEmbed(candidate)!.src);
    if (PLAYABLE.test(player.body)) return candidate;
  }
  throw AppError.validation(
    "This Facebook link isn't a video we can show. Open the live video on Facebook, tap Share → Copy link, and paste that link here.",
  );
}

/** Drops tracking parameters (mibextid, rdid…) from a Facebook video link. */
function cleanFacebookLink(url: string) {
  const u = new URL(url);
  const v = u.searchParams.get("v");
  u.search = v ? `?v=${v}` : "";
  u.hash = "";
  return u.toString();
}

/** A playable video loads Facebook's full player; an error page doesn't. */
const PLAYABLE = /oz_www_pdash|checkAutoplayableBeforePlaying/;

async function checkYouTubeVideo(url: string): Promise<string | null> {
  const id = toVideoEmbed(url)?.src.match(/\/embed\/([\w-]+)/)?.[1];
  if (!id) return null;
  const res = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
  if (res.status === 401 || res.status === 403) {
    throw AppError.validation("This video's owner doesn't allow it on other websites. In YouTube Studio, turn on “Allow embedding”.");
  }
  if (!res.ok) throw AppError.validation("We couldn't find this YouTube video. It may be private or deleted.");
  try {
    return (JSON.parse(res.body) as { title?: string }).title ?? null;
  } catch {
    return null;
  }
}

async function checkYouTubeChannel(url: string): Promise<Pick<VideoCheck, "title" | "live">> {
  const id = toVideoEmbed(url)?.src.match(/channel=(UC[\w-]{22})/)?.[1];
  if (!id) return { title: null, live: null };
  const res = await get(`https://www.youtube.com/channel/${id}/live`);
  if (!res.ok) throw AppError.validation("We couldn't find this YouTube channel. Check the link and try again.");
  const html = res.body;
  const onStream = /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=/.test(html);
  const live = !onStream ? "offline" : /"isLive":true/.test(html) ? "live" : "upcoming";
  const channelName =
    html.match(/"ownerChannelName":"([^"]+)"/)?.[1] ??
    (onStream ? (html.match(/"author":"([^"]+)"/)?.[1] ?? null) : metaTitle(html));
  return { title: channelName, live };
}

export async function checkVideoLink(input: string): Promise<VideoCheck> {
  let url = normalizeVideoUrl(input);

  if (needsLookup(url)) {
    const host = new URL(url).hostname;
    url = /youtube/i.test(host) ? await resolveYouTubeChannel(url) : await resolveFacebookShortLink(url);
  }
  const converted = url !== input.trim();

  const embed = toVideoEmbed(url);
  if (!embed) throw AppError.validation("Use a Facebook or YouTube video, live stream, channel or Page link.");

  if (embed.kind === "youtube-video") return { url, converted, kind: embed.kind, title: await checkYouTubeVideo(url), live: null };
  if (embed.kind === "youtube-channel") return { url, converted, kind: embed.kind, ...(await checkYouTubeChannel(url)) };
  if (embed.kind === "facebook-video") {
    // Save the clean link Facebook's player accepts (drops ?ref=… and the like).
    const clean = new URL(embed.src).searchParams.get("href") ?? url;
    const page = await get(embed.src);
    // A playable video loads Facebook's full player; an error page doesn't.
    const playable = PLAYABLE.test(page.body);
    return {
      url: clean,
      converted: clean !== input.trim(),
      kind: embed.kind,
      title: null,
      live: null,
      warning: playable
        ? null
        : "Facebook won't play this video on other websites. Check that it is set to Public (not Friends) and posted from a Page, and that the live stream hasn't been deleted.",
    };
  }
  // Facebook Pages can't be checked without a Facebook app; the preview shows the result.
  return { url, converted, kind: embed.kind, title: null, live: null };
}

/** A YouTube video's title (Facebook gives none without an app); null if unknown. */
export async function videoTitle(url: string): Promise<string | null> {
  return toVideoEmbed(url)?.kind === "youtube-video" ? checkYouTubeVideo(url) : null;
}

/** Share and short links in Past services become video links before saving (see resolveLiveLink). */
export async function resolveRecordingLinks(data: unknown): Promise<unknown> {
  const items = (data as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return data;
  const resolved = [];
  for (const [index, item] of items.entries()) {
    const url = (item as { videoUrl?: unknown } | null)?.videoUrl;
    if (typeof url !== "string" || !needsLookup(url)) {
      resolved.push(item);
      continue;
    }
    try {
      resolved.push({ ...(item as object), videoUrl: (await checkVideoLink(url)).url });
    } catch (error) {
      const message = error instanceof AppError ? error.message : "We couldn't open this link. Try again.";
      throw AppError.validation(message, { [`items.${index}.videoUrl`]: [message] });
    }
  }
  return { ...(data as object), items: resolved };
}

/**
 * Before the live section is saved: a share or short link is swapped for
 * the video link it points to, so pasting Facebook's "Copy link" just works
 * even without pressing "Test link". If it can't be resolved, saving stops
 * with the reason shown on the link field (a share link can't be embedded).
 */
export async function resolveLiveLink(data: unknown): Promise<unknown> {
  const url = (data as { videoUrl?: unknown } | null)?.videoUrl;
  if (typeof url !== "string" || !needsLookup(url)) return data;
  try {
    const { url: resolved } = await checkVideoLink(url);
    return { ...(data as object), videoUrl: resolved };
  } catch (error) {
    const message = error instanceof AppError ? error.message : "We couldn't open this link. Try again.";
    throw AppError.validation(message, { videoUrl: [message] });
  }
}
