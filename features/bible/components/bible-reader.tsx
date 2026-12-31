"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  Link2,
  Minus,
  Plus,
  Search,
  Share2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Toaster } from "@/components/ui/sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/twMerge";
import { BOOKS, biblePath, bookById, bookLabel, formatReference, TRANSLATIONS, translationById } from "../books";
import type { Chapter, ChapterBlock, VerseText } from "../types";
import { useStored } from "../use-stored";
import { BibleSearch } from "./bible-search";
import { PassagePicker } from "./passage-picker";

const SIZES = ["text-base leading-8", "text-lg leading-9", "text-xl leading-10", "text-2xl leading-[2.75rem]"];
const DEFAULT_SIZE = 1;
const SIZE_KEY = "fdm.bible.size";
export const LAST_READ_KEY = "fdm.bible.last";
type LastRead = { t: string; b: string; c: number };

function parseLastRead(raw: string | null): LastRead | null {
  try {
    const last = JSON.parse(raw ?? "null") as LastRead | null;
    return last && bookById(last.b) && translationById(last.t) ? last : null;
  } catch {
    return null;
  }
}

/** The chapter before/after, crossing into the previous/next book. */
function neighbour(bookId: string, chapter: number, dir: -1 | 1) {
  const i = BOOKS.findIndex((b) => b.id === bookId);
  const next = chapter + dir;
  if (next >= 1 && next <= BOOKS[i].chapters) return { book: BOOKS[i], chapter: next };
  const other = BOOKS[i + dir];
  if (!other) return null;
  return { book: other, chapter: dir === 1 ? 1 : other.chapters };
}

type Para =
  | { kind: "heading"; text: string }
  | { kind: "subtitle"; text: string }
  | { kind: "para"; verses: Array<{ number: number; parts: VerseText[] }> };

function toParagraphs(blocks: ChapterBlock[]): Para[] {
  const out: Para[] = [];
  let current: Extract<Para, { kind: "para" }> | null = null;
  for (const b of blocks) {
    if (b.type === "heading" || b.type === "subtitle") {
      out.push({ kind: b.type, text: b.text });
      current = null;
    } else if (b.type === "break") {
      current = null;
    } else {
      if (!current) {
        current = { kind: "para", verses: [] };
        out.push(current);
      }
      current.verses.push({ number: b.number, parts: b.parts });
    }
  }
  return out;
}

/** 16, 17, 19 → "16–17, 19" */
function rangeLabel(numbers: number[]) {
  const sorted = [...numbers].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];
    while (sorted[i + 1] === sorted[i] + 1) i++;
    parts.push(start === sorted[i] ? `${start}` : `${start}–${sorted[i]}`);
  }
  return parts.join(", ");
}

type ReaderProps = {
  translationId: string;
  bookId: string;
  chapterNumber: number;
  chapter: Chapter;
  /** Opened at /bible with no passage chosen. */
  isDefault: boolean;
};

/**
 * The reader. Keyed by passage (and linked verse), so selection, audio and
 * the highlighted verse start fresh on every chapter.
 */
export function BibleReader(props: ReaderProps) {
  const searchParams = useSearchParams();
  const linked = Number(searchParams.get("v")) || 0;
  const initialQuery = searchParams.get("q") ?? "";
  return (
    <ReaderView
      key={`${props.translationId}-${props.bookId}-${props.chapterNumber}-${linked}`}
      {...props}
      linked={linked}
      initialQuery={initialQuery}
    />
  );
}

function ReaderView({
  translationId,
  bookId,
  chapterNumber,
  chapter,
  isDefault,
  linked,
  initialQuery,
}: ReaderProps & { linked: number; initialQuery: string }) {
  const router = useRouter();
  const translation = translationById(translationId)!;
  const book = bookById(bookId)!;
  const paragraphs = useMemo(() => toParagraphs(chapter.blocks), [chapter.blocks]);
  const verseText = useMemo(() => {
    const map = new Map<number, string>();
    for (const b of chapter.blocks)
      if (b.type === "verse") map.set(b.number, [map.get(b.number), ...b.parts.map((p) => p.text)].filter(Boolean).join(" "));
    return map;
  }, [chapter.blocks]);

  const prev = neighbour(book.id, chapterNumber, -1);
  const next = neighbour(book.id, chapterNumber, 1);

  // ---------- Preferences & memory (this browser only) ----------
  const [storedSize, storeSize] = useStored(SIZE_KEY);
  const size = storedSize !== null && Number(storedSize) >= 0 && Number(storedSize) < SIZES.length ? Number(storedSize) : DEFAULT_SIZE;
  const changeSize = (delta: number) => storeSize(String(Math.min(SIZES.length - 1, Math.max(0, size + delta))));

  const [storedLast, storeLast] = useStored(LAST_READ_KEY);
  const last = parseLastRead(storedLast);
  // On the bare /bible page, offer to pick up where they left off.
  const continueTo = isDefault && last && !(last.b === book.id && last.c === chapterNumber) ? last : null;
  useEffect(() => {
    if (!isDefault) storeLast(JSON.stringify({ t: translation.short, b: book.id, c: chapterNumber }));
  }, [isDefault, storeLast, translation.short, book.id, chapterNumber]);

  // ---------- Selection (from ?v= or taps) ----------
  const [selected, setSelected] = useState<Set<number>>(() => new Set(linked ? [linked] : []));
  const [flash, setFlash] = useState(linked);
  // Scoped lookups: Next keeps the previous chapter mounted (hidden), so ids repeat.
  const articleRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (linked) articleRef.current?.querySelector(`[data-verse="${linked}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    const t = setTimeout(() => setFlash(0), 2500);
    return () => clearTimeout(t);
  }, [linked]);

  const toggle = (n: number) =>
    setSelected((s) => {
      const nextSet = new Set(s);
      if (nextSet.has(n)) nextSet.delete(n);
      else nextSet.add(n);
      return nextSet;
    });

  const selectionList = [...selected].sort((a, b) => a - b);
  const reference = `${bookLabel(book, chapterNumber)} ${chapterNumber}:${rangeLabel(selectionList)}`;
  const selectionText = () =>
    `“${selectionList.map((n) => verseText.get(n)?.trim()).join(" ")}” — ${reference} (${translation.short})`;
  const selectionUrl = () => `${window.location.origin}${biblePath(translation.id, book.id, chapterNumber, selectionList[0])}`;

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(done);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  };
  const share = async () => {
    const data = { title: reference, text: selectionText(), url: selectionUrl() };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* cancelled */
      }
    } else copy(`${data.text}\n${data.url}`, "Verse and link copied");
  };

  // ---------- Search & picker ----------
  const [searchOpen, setSearchOpen] = useState(Boolean(initialQuery));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [listening, setListening] = useState(false);

  const go = (b: string, c: number, v?: number, t = translation.id) => router.push(biblePath(t, b, c, v));

  // ← → change chapter; / or Ctrl+K search; Esc clears the selection.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const typing = (e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable], [role=dialog]");
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
      e.preventDefault();
      setSearchOpen(true);
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowLeft" && prev) go(prev.book.id, prev.chapter);
    if (e.key === "ArrowRight" && next) go(next.book.id, next.chapter);
    if (e.key === "Escape") setSelected(new Set());
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  return (
    <>
      {/* ---------- Toolbar ---------- */}
      <div className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3 sm:px-6">
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="flex min-w-0 items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-base font-semibold transition-colors hover:bg-muted sm:text-lg"
          >
            <span className="truncate">
              {bookLabel(book, chapterNumber)} {chapterNumber}
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>

          <Select value={translation.id} onValueChange={(t) => go(book.id, chapterNumber, linked || undefined, t)}>
            <SelectTrigger className="h-8 w-auto gap-1 rounded-full border-none bg-muted px-3 text-xs font-semibold shadow-none" aria-label="Translation">
              <SelectValue>{translation.short}</SelectValue>
            </SelectTrigger>
            <SelectContent align="start">
              {TRANSLATIONS.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  <span className="font-semibold">{t.short}</span>
                  <span className="ml-2 text-muted-foreground">
                    {t.name}
                    {t.language !== "English" && ` (${t.language})`}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm text-muted-foreground shadow-xs transition-colors hover:text-foreground"
              aria-label="Search the Bible"
            >
              <Search className="size-4" aria-hidden />
              <span className="hidden md:inline">Search</span>
              <kbd className="hidden rounded border bg-muted px-1.5 text-[10px] font-medium md:inline">Ctrl K</kbd>
            </button>
            <div className="hidden items-center rounded-full border bg-card sm:flex">
              <button type="button" onClick={() => changeSize(-1)} disabled={size === 0} aria-label="Smaller text" className="flex size-8 items-center justify-center rounded-l-full text-muted-foreground hover:text-foreground disabled:opacity-40">
                <Minus className="size-3.5" />
              </button>
              <span className="text-xs font-semibold text-muted-foreground" aria-hidden>
                Aa
              </span>
              <button type="button" onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label="Larger text" className="flex size-8 items-center justify-center rounded-r-full text-muted-foreground hover:text-foreground disabled:opacity-40">
                <Plus className="size-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => changeSize(size === SIZES.length - 1 ? -SIZES.length : 1)}
              aria-label="Change text size"
              className="flex size-8 items-center justify-center rounded-full border bg-card text-xs font-semibold text-muted-foreground sm:hidden"
            >
              Aa
            </button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-2xl px-5 pt-10 pb-40 sm:px-6 sm:pt-14">
        {continueTo && (
          <Link
            href={biblePath(continueTo.t, continueTo.b, continueTo.c)}
            className="mb-8 flex items-center justify-between gap-3 rounded-2xl border bg-cream p-4 text-sm transition-colors hover:border-primary"
          >
            <span className="flex items-center gap-3">
              <BookOpen className="size-5 text-primary" aria-hidden />
              <span>
                Continue reading <strong className="font-semibold">{formatReference(bookById(continueTo.b)!, continueTo.c)}</strong>
              </span>
            </span>
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        )}

        {/* ---------- Title ---------- */}
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">
            {book.testament === "OT" ? "Old Testament" : "New Testament"}
            <span className="ml-3 rounded-full bg-muted px-2 py-0.5 tracking-normal">{translation.short}</span>
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">{bookLabel(book, chapterNumber)}</h1>
          <p className="mt-1 font-display text-6xl leading-none font-semibold text-primary sm:text-7xl">{chapterNumber}</p>
          {chapter.audio && (
            <div className="mt-6 flex justify-center">
              {listening ? (
                <div className="flex w-full max-w-md items-center gap-2 rounded-full border bg-card p-1.5 pl-4 shadow-soft">
                  <Headphones className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <audio src={chapter.audio} controls autoPlay className="h-9 min-w-0 flex-1" />
                  <button type="button" onClick={() => setListening(false)} aria-label="Close audio" className="flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-muted">
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setListening(true)}
                  className="inline-flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium shadow-xs transition-colors hover:border-primary"
                >
                  <Headphones className="size-4" aria-hidden /> Listen to this chapter
                </button>
              )}
            </div>
          )}
        </div>

        {/* ---------- Text ---------- */}
        <article ref={articleRef} className={cn("font-display text-foreground/90", SIZES[size])} lang={translation.language === "Français" ? "fr" : "en"}>
          {paragraphs.map((p, i) =>
            p.kind === "heading" ? (
              <h2 key={i} className="mt-10 mb-3 font-sans text-sm font-bold tracking-wide text-foreground first:mt-0">
                {p.text}
              </h2>
            ) : p.kind === "subtitle" ? (
              <p key={i} className="mb-3 font-sans text-sm text-muted-foreground italic">
                {p.text}
              </p>
            ) : (
              <p key={i} className="mb-5">
                {p.verses.map((v) => (
                  <span
                    key={v.number}
                    id={`v${v.number}`}
                    data-verse={v.number}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected.has(v.number)}
                    onClick={() => toggle(v.number)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle(v.number))}
                    className={cn(
                      "scroll-mt-28 cursor-pointer rounded-md decoration-primary decoration-2 underline-offset-4 transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      selected.has(v.number) && "bg-primary/20 underline",
                      flash === v.number && "bg-primary/40",
                    )}
                  >
                    {v.parts.map((part, j) => (
                      <span
                        key={j}
                        className={cn(
                          part.jesus && "text-red-700 dark:text-red-400",
                          // Poetry: one line per phrase, the second of each pair indented.
                          part.poem && "block",
                          // Hanging indent: a wrapped line continues further in than it starts.
                          part.poem === 1 && "-indent-6 pl-6",
                          part.poem && part.poem >= 2 && "-indent-6 pl-12",
                          part.title && "block font-sans text-[0.8em] text-muted-foreground italic",
                        )}
                      >
                        {/* The verse number sits on the verse's first line (prose or poetry). */}
                        {j === 0 && (
                          <sup className="mr-1 ml-0.5 font-sans text-[0.6em] font-bold not-italic text-primary select-none">{v.number}</sup>
                        )}
                        {j > 0 && !part.poem && !part.title && !v.parts[j - 1].title ? " " : null}
                        {part.text}
                      </span>
                    ))}{" "}
                  </span>
                ))}
              </p>
            ),
          )}
        </article>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          {translation.name} (public domain)
          {translation.id === "BSB" && <span className="block">Words of Jesus in red</span>}
        </p>

        {/* ---------- Previous / next ---------- */}
        <nav className="mt-10 grid grid-cols-2 gap-3" aria-label="Chapters">
          {prev ? (
            <Link
              href={biblePath(translation.id, prev.book.id, prev.chapter)}
              className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition-colors hover:border-primary"
            >
              <ChevronLeft className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" aria-hidden />
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">Previous</span>
                <span className="block truncate font-medium">{formatReference(prev.book, prev.chapter)}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={biblePath(translation.id, next.book.id, next.chapter)}
              className="group flex items-center justify-end gap-3 rounded-2xl border bg-card p-4 text-right transition-colors hover:border-primary"
            >
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">Next</span>
                <span className="block truncate font-medium">{formatReference(next.book, next.chapter)}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          )}
        </nav>
        <p className="mt-4 hidden text-center text-xs text-muted-foreground sm:block">
          Tip: use ← → to change chapter, / to search, and tap verses to copy or share them.
        </p>
      </main>

      {/* ---------- Selected verses ---------- */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-all duration-300",
          selected.size ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0",
        )}
        aria-hidden={!selected.size}
      >
        <div className="flex w-full max-w-xl items-center gap-1 rounded-2xl border bg-foreground p-1.5 pl-4 text-background shadow-glow">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{selected.size ? reference : ""}</span>
          <button type="button" onClick={() => copy(selectionText(), "Copied")} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium hover:bg-background/10">
            <Copy className="size-4" aria-hidden /> <span className="hidden sm:inline">Copy</span>
          </button>
          <button type="button" onClick={() => copy(selectionUrl(), "Link copied")} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium hover:bg-background/10">
            <Link2 className="size-4" aria-hidden /> <span className="hidden sm:inline">Link</span>
          </button>
          <button type="button" onClick={share} className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
            <Share2 className="size-4" aria-hidden /> Share
          </button>
          <button type="button" onClick={() => setSelected(new Set())} aria-label="Clear selection" className="flex size-9 items-center justify-center rounded-xl hover:bg-background/10">
            <X className="size-4" />
          </button>
        </div>
      </div>

      <PassagePicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        currentBook={book.id}
        currentChapter={chapterNumber}
        onPick={(b, c) => {
          setPickerOpen(false);
          go(b, c);
        }}
      />
      <BibleSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        translation={translation}
        initialQuery={initialQuery}
        onGo={(b, c, v) => {
          setSearchOpen(false);
          go(b, c, v);
        }}
      />
      <Toaster position="top-center" />
    </>
  );
}

export function ReaderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading chapter">
      <div className="h-14 border-b" />
      <div className="mx-auto grid max-w-2xl gap-4 px-6 pt-14">
        <Skeleton className="mx-auto h-4 w-40" />
        <Skeleton className="mx-auto h-12 w-56" />
        <Skeleton className="mx-auto mb-8 h-16 w-20" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-5" style={{ width: `${70 + ((i * 37) % 30)}%` }} />
        ))}
      </div>
    </div>
  );
}
