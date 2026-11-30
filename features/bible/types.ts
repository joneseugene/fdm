/** Client-safe shapes shared by the Bible server code, API and reader. */

export type VerseText = {
  text: string;
  /** Words of Jesus (shown in red). */
  jesus?: boolean;
  /** A poetry line and its indent level (1 = first line of a pair, 2+ = indented). */
  poem?: number;
  /** A psalm's title ("A Psalm of David."). */
  title?: boolean;
};

export type ChapterBlock =
  | { type: "heading"; text: string }
  | { type: "subtitle"; text: string }
  | { type: "break" }
  | { type: "verse"; number: number; parts: VerseText[] };

export type Chapter = { blocks: ChapterBlock[]; verses: number; audio: string | null };

export type SearchResult = { book: string; chapter: number; verse: number; text: string };
export type SearchResponse = {
  total: number;
  page: number;
  pageSize: number;
  results: SearchResult[];
  counts: { OT: number; NT: number };
};
