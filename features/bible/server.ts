import "server-only";
import { cacheLife, cacheTag } from "next/cache";

import { logger } from "@/server/core/logger";
import { BOOKS, bookIndex, type Translation } from "./books";
import type { Chapter, ChapterBlock, SearchResponse, VerseText } from "./types";

/**
 * Bible text from the Free Use Bible API (bible.helloao.org): public-domain
 * translations as static JSON on a CDN. Chapters are cached for good (the
 * text never changes); search runs over a per-translation index kept in
 * memory, built once per server instance.
 */

const API = "https://bible.helloao.org/api";

type ApiContent =
  | string
  | { text?: string; wordsOfJesus?: boolean; poem?: number; descriptive?: boolean; noteId?: number; heading?: string; lineBreak?: boolean };
type ApiItem =
  | { type: "heading"; content: string[] }
  | { type: "line_break"; paragraph?: string }
  | { type: "hebrew_subtitle"; content: ApiContent[] }
  | { type: "verse"; number: number; content: ApiContent[] };
type ApiChapter = {
  chapter: { number: number; content: ApiItem[] };
  numberOfVerses: number;
  thisChapterAudioLinks?: Record<string, string>;
};

/** KJV marks paragraphs with "¶"; the reader shows paragraphs instead. */
const clean = (s: string) => s.replace(/¶\s*/g, "");

/**
 * A verse arrives as separate pieces (no spaces between them): plain text,
 * words of Jesus, poetry lines (with an indent level) and a psalm's title.
 * Footnote markers are dropped.
 */
function partsOf(content: ApiContent[]): VerseText[] {
  const parts: VerseText[] = [];
  for (const c of content) {
    const text = clean(typeof c === "string" ? c : (c.text ?? "")).trim();
    if (!text) continue;
    if (typeof c === "string") parts.push({ text });
    else
      parts.push({
        text,
        jesus: c.wordsOfJesus || undefined,
        poem: c.poem || undefined,
        title: c.descriptive || undefined,
      });
  }
  return parts;
}

/** Pieces joined as plain text (search index, copying). */
export const plainText = (parts: VerseText[]) => parts.map((p) => p.text).join(" ");

/** One chapter, normalised for the reader. Cached indefinitely. */
export async function getChapter(translation: Translation, bookId: string, chapter: number): Promise<Chapter | null> {
  "use cache";
  cacheLife("max");
  cacheTag("bible");

  const res = await fetch(`${API}/${translation.id}/${bookId}/${chapter}.json`).catch((error) => {
    logger.warn("Bible chapter fetch failed", { bookId, chapter, message: (error as Error)?.message });
    return null;
  });
  if (!res?.ok) {
    if (res && res.status !== 404) throw new Error(`Bible API responded ${res.status}`);
    return null;
  }
  const data = (await res.json()) as ApiChapter;

  const blocks: ChapterBlock[] = [];
  for (const item of data.chapter.content) {
    if (item.type === "heading") blocks.push({ type: "heading", text: item.content.join(" ") });
    else if (item.type === "hebrew_subtitle") blocks.push({ type: "subtitle", text: plainText(partsOf(item.content)) });
    else if (item.type === "line_break") {
      if (blocks.at(-1)?.type !== "break") blocks.push({ type: "break" });
    } else if (item.type === "verse") {
      const parts = partsOf(item.content);
      if (parts.length) blocks.push({ type: "verse", number: item.number, parts });
    }
  }

  const audio = data.thisChapterAudioLinks ? (Object.values(data.thisChapterAudioLinks)[0] ?? null) : null;
  return { blocks, verses: data.numberOfVerses, audio };
}

// ---------- Search ----------

type Indexed = { b: number; c: number; v: number; text: string; norm: string };

export const normalizeForSearch = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

type SimpleTranslation = {
  books: Array<{
    id: string;
    chapters: Array<{ chapter: { number: number; content: Array<{ type: string; number?: number; text?: string | ApiContent[] }> } }>;
  }>;
};

const indexes = new Map<string, Promise<Indexed[]>>();

/** All verses of a translation, built once per server instance (about 31,000 rows). */
function loadIndex(translation: Translation): Promise<Indexed[]> {
  let index = indexes.get(translation.id);
  if (!index) {
    index = (async () => {
      const started = Date.now();
      // ~8 MB: too big for Next's data cache, so it's kept in memory instead.
      const res = await fetch(`${API}/${translation.id}/complete.simple.json`, {
        cache: "no-store",
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) throw new Error(`Bible API responded ${res.status}`);
      const data = (await res.json()) as SimpleTranslation;
      const rows: Indexed[] = [];
      for (const book of data.books) {
        const b = bookIndex(book.id);
        if (b < 0) continue;
        for (const { chapter } of book.chapters) {
          for (const item of chapter.content) {
            if (item.type !== "verse" || !item.number) continue;
            const text = typeof item.text === "string" ? item.text : plainText(partsOf(item.text ?? []));
            if (text) rows.push({ b, c: chapter.number, v: item.number, text, norm: ` ${normalizeForSearch(text)} ` });
          }
        }
      }
      logger.info("Bible search index ready", { translation: translation.id, verses: rows.length, ms: Date.now() - started });
      return rows;
    })();
    // A failed load is retried on the next search.
    index.catch(() => indexes.delete(translation.id));
    indexes.set(translation.id, index);
  }
  return index;
}

const PAGE_SIZE = 25;

/**
 * Verses containing every word typed (in any order, any accents/case).
 * Exact phrases rank first, then Bible order. "testament" narrows to OT/NT.
 */
export async function searchBible(
  translation: Translation,
  query: string,
  page = 1,
  testament?: "OT" | "NT",
): Promise<SearchResponse> {
  const words = normalizeForSearch(query).split(" ").filter((w) => w.length > 1 || /\d/.test(w));
  if (!words.length) return { total: 0, page, pageSize: PAGE_SIZE, results: [], counts: { OT: 0, NT: 0 } };

  const index = await loadIndex(translation);
  const phrase = ` ${words.join(" ")} `;
  // Whole words count more than parts of words ("love" beats "beloved").
  const matches: Array<{ row: Indexed; score: number }> = [];
  for (const row of index) {
    if (!words.every((w) => row.norm.includes(w))) continue;
    let score = row.norm.includes(phrase) ? 100 : 0;
    for (const w of words) if (row.norm.includes(` ${w} `)) score += 10;
    matches.push({ row, score });
  }
  const counts = { OT: 0, NT: 0 };
  for (const m of matches) counts[BOOKS[m.row.b].testament]++;
  const filtered = testament ? matches.filter((m) => BOOKS[m.row.b].testament === testament) : matches;
  filtered.sort((a, b) => b.score - a.score || a.row.b - b.row.b || a.row.c - b.row.c || a.row.v - b.row.v);

  const start = (page - 1) * PAGE_SIZE;
  return {
    total: filtered.length,
    page,
    pageSize: PAGE_SIZE,
    counts,
    results: filtered.slice(start, start + PAGE_SIZE).map(({ row }) => ({
      book: BOOKS[row.b].id,
      chapter: row.c,
      verse: row.v,
      text: row.text,
    })),
  };
}
