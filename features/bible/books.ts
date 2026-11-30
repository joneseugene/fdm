/**
 * The Bible's books, translations and a forgiving reference parser
 * ("jn 3:16", "1 Cor 13", "psalm 23:1-6"). Client-safe; no network.
 * Text comes from the Free Use Bible API (bible.helloao.org), public domain.
 */

export type Testament = "OT" | "NT";
export type Book = { id: string; name: string; chapters: number; testament: Testament; aliases: string[] };

// id (USFM), name, chapters, extra abbreviations
const RAW: Array<[string, string, number, string?]> = [
  ["GEN", "Genesis", 50, "gn ge gen"],
  ["EXO", "Exodus", 40, "ex exo exod"],
  ["LEV", "Leviticus", 27, "lv lev"],
  ["NUM", "Numbers", 36, "nm nu num"],
  ["DEU", "Deuteronomy", 34, "dt deut deu"],
  ["JOS", "Joshua", 24, "josh jos"],
  ["JDG", "Judges", 21, "jdg judg jg"],
  ["RUT", "Ruth", 4, "ru rth"],
  ["1SA", "1 Samuel", 31, "1sam 1sa 1sm"],
  ["2SA", "2 Samuel", 24, "2sam 2sa 2sm"],
  ["1KI", "1 Kings", 22, "1kgs 1ki 1kg"],
  ["2KI", "2 Kings", 25, "2kgs 2ki 2kg"],
  ["1CH", "1 Chronicles", 29, "1chr 1ch 1chron"],
  ["2CH", "2 Chronicles", 36, "2chr 2ch 2chron"],
  ["EZR", "Ezra", 10, "ezr"],
  ["NEH", "Nehemiah", 13, "neh ne"],
  ["EST", "Esther", 10, "est esth"],
  ["JOB", "Job", 42, "jb"],
  ["PSA", "Psalms", 150, "ps psa psalm pss psm"],
  ["PRO", "Proverbs", 31, "pr prov pro prv"],
  ["ECC", "Ecclesiastes", 12, "ec eccl ecc qoh"],
  ["SNG", "Song of Songs", 8, "song sos songofsolomon sg canticles"],
  ["ISA", "Isaiah", 66, "is isa"],
  ["JER", "Jeremiah", 52, "jer je jr"],
  ["LAM", "Lamentations", 5, "lam la"],
  ["EZK", "Ezekiel", 48, "ezek eze ezk"],
  ["DAN", "Daniel", 12, "dan da dn"],
  ["HOS", "Hosea", 14, "hos ho"],
  ["JOL", "Joel", 3, "jl joe"],
  ["AMO", "Amos", 9, "am amo"],
  ["OBA", "Obadiah", 1, "ob obad oba"],
  ["JON", "Jonah", 4, "jnh jon"],
  ["MIC", "Micah", 7, "mic mi"],
  ["NAM", "Nahum", 3, "na nah nam"],
  ["HAB", "Habakkuk", 3, "hab hb"],
  ["ZEP", "Zephaniah", 3, "zeph zep zp"],
  ["HAG", "Haggai", 2, "hag hg"],
  ["ZEC", "Zechariah", 14, "zech zec zc"],
  ["MAL", "Malachi", 4, "mal ml"],
  ["MAT", "Matthew", 28, "mt matt mat"],
  ["MRK", "Mark", 16, "mk mrk mar"],
  ["LUK", "Luke", 24, "lk luk lu"],
  ["JHN", "John", 21, "jn jhn joh"],
  ["ACT", "Acts", 28, "ac act"],
  ["ROM", "Romans", 16, "rm rom ro"],
  ["1CO", "1 Corinthians", 16, "1cor 1co"],
  ["2CO", "2 Corinthians", 13, "2cor 2co"],
  ["GAL", "Galatians", 6, "gal ga"],
  ["EPH", "Ephesians", 6, "eph ephes"],
  ["PHP", "Philippians", 4, "phil php pp"],
  ["COL", "Colossians", 4, "col co"],
  ["1TH", "1 Thessalonians", 5, "1thess 1th 1thes"],
  ["2TH", "2 Thessalonians", 3, "2thess 2th 2thes"],
  ["1TI", "1 Timothy", 6, "1tim 1ti 1tm"],
  ["2TI", "2 Timothy", 4, "2tim 2ti 2tm"],
  ["TIT", "Titus", 3, "tit ti"],
  ["PHM", "Philemon", 1, "phlm phm philem"],
  ["HEB", "Hebrews", 13, "heb he"],
  ["JAS", "James", 5, "jas jm jam"],
  ["1PE", "1 Peter", 5, "1pet 1pe 1pt"],
  ["2PE", "2 Peter", 3, "2pet 2pe 2pt"],
  ["1JN", "1 John", 5, "1jn 1jo 1john"],
  ["2JN", "2 John", 1, "2jn 2jo 2john"],
  ["3JN", "3 John", 1, "3jn 3jo 3john"],
  ["JUD", "Jude", 1, "jud jd"],
  ["REV", "Revelation", 22, "rev re rv revelations apocalypse"],
];

const squash = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^(first|1st|i)\s+/, "1")
    .replace(/^(second|2nd|ii)\s+/, "2")
    .replace(/^(third|3rd|iii)\s+/, "3")
    .replace(/[^a-z0-9]/g, "");

export const BOOKS: Book[] = RAW.map(([id, name, chapters, extra], i) => ({
  id,
  name,
  chapters,
  testament: i < 39 ? "OT" : "NT",
  aliases: [squash(name), squash(id), ...(extra?.split(" ") ?? [])],
}));

const BY_ID = new Map(BOOKS.map((b) => [b.id, b]));
export const bookById = (id: string) => BY_ID.get(id.toUpperCase());
export const bookIndex = (id: string) => BOOKS.findIndex((b) => b.id === id.toUpperCase());

// ---------- Translations (all public domain) ----------

export type Translation = { id: string; short: string; name: string; language: string; audio?: boolean };
export const TRANSLATIONS: Translation[] = [
  { id: "BSB", short: "BSB", name: "Berean Standard Bible", language: "English", audio: true },
  { id: "eng_kjv", short: "KJV", name: "King James Version", language: "English" },
  { id: "ENGWEBP", short: "WEB", name: "World English Bible", language: "English" },
  { id: "eng_asv", short: "ASV", name: "American Standard Version", language: "English" },
  { id: "eng_bbe", short: "BBE", name: "Bible in Basic English", language: "English" },
  { id: "eng_ylt", short: "YLT", name: "Young's Literal Translation", language: "English" },
  { id: "fra_lsg", short: "LSG", name: "Louis Segond 1910", language: "Français" },
];
export const DEFAULT_TRANSLATION = "BSB";
export const translationById = (id: string) =>
  TRANSLATIONS.find((t) => t.id.toLowerCase() === id.toLowerCase() || t.short.toLowerCase() === id.toLowerCase());

// ---------- Links ----------

export const biblePath = (t: string, book: string, chapter: number, verse?: number) =>
  `/bible/${translationById(t)?.short ?? t}/${book}/${chapter}${verse ? `?v=${verse}` : ""}`;

/** "Psalm 23" for one psalm, "Psalms" for the book. */
export const bookLabel = (book: Book, chapter?: number) => (book.id === "PSA" && chapter ? "Psalm" : book.name);

export const formatReference = (book: Book, chapter?: number, verse?: number, verseEnd?: number) =>
  `${bookLabel(book, chapter)}${chapter ? ` ${chapter}` : ""}${chapter && verse ? `:${verse}${verseEnd && verseEnd > verse ? `–${verseEnd}` : ""}` : ""}`;

// ---------- Parsing ----------

/** Books whose names or abbreviations start with what was typed (best first). */
export function matchBooks(text: string, limit = 6): Book[] {
  const q = squash(text);
  if (!q) return [];
  const exact = BOOKS.filter((b) => b.aliases.includes(q));
  const prefix = BOOKS.filter((b) => !exact.includes(b) && b.aliases.some((a) => a.startsWith(q)));
  const inside = q.length >= 3 ? BOOKS.filter((b) => !exact.includes(b) && !prefix.includes(b) && squash(b.name).includes(q)) : [];
  return [...exact, ...prefix, ...inside].slice(0, limit);
}

export type ParsedReference = { book: Book; chapter?: number; verse?: number; verseEnd?: number };

/** "john 3:16", "1 cor 13", "ps 23 1-3", "Rom 8.28" → a reference, or null. */
export function parseReference(input: string): ParsedReference | null {
  const m = input
    .trim()
    .match(/^((?:[1-3]|i{1,3}|first|second|third|1st|2nd|3rd)\s*)?([a-zà-ÿ][a-zà-ÿ.\s]*?)\s*(\d+)?(?:\s*[:.\s]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/i);
  if (!m) return null;
  const [, num, name, ch, v, vEnd] = m;
  const book = matchBooks(`${num ?? ""} ${name}`.trim(), 1)[0];
  if (!book) return null;
  const chapter = ch ? Number(ch) : undefined;
  // One-chapter books: "Jude 3" means verse 3.
  if (book.chapters === 1 && chapter && !v) return { book, chapter: 1, verse: chapter };
  if (chapter !== undefined && (chapter < 1 || chapter > book.chapters)) return null;
  return {
    book,
    chapter,
    verse: v ? Number(v) : undefined,
    verseEnd: vEnd ? Number(vEnd) : undefined,
  };
}

/** Suggested passages (search box and home page). */
export const POPULAR = [
  { label: "Psalm 23", book: "PSA", chapter: 23 },
  { label: "John 3:16", book: "JHN", chapter: 3, verse: 16 },
  { label: "Romans 8", book: "ROM", chapter: 8 },
  { label: "1 Corinthians 13", book: "1CO", chapter: 13 },
  { label: "Matthew 5", book: "MAT", chapter: 5 },
  { label: "Isaiah 40", book: "ISA", chapter: 40 },
  { label: "Philippians 4", book: "PHP", chapter: 4 },
  { label: "Proverbs 3", book: "PRO", chapter: 3 },
];
