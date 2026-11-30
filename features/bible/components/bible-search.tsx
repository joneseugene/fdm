"use client";

import { useEffect, useMemo, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { ArrowRight, BookMarked, BookOpen, CornerDownLeft, Loader2, Search, Sparkles, X } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/utils/twMerge";
import { bookById, formatReference, matchBooks, parseReference, POPULAR, type Translation } from "../books";
import type { SearchResponse } from "../types";

/** Wrap every searched word in <mark>. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-primary/35 px-0.5 text-foreground">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; data: SearchResponse; query: string };

const ITEM =
  "flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-muted";

/**
 * One box for everything: type a reference ("jn 3:16", "ps 23") to jump
 * there, a book name to open it, or any words to search every verse.
 */
export function BibleSearch({
  open,
  onOpenChange,
  translation,
  initialQuery = "",
  onGo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  translation: Translation;
  initialQuery?: string;
  onGo: (book: string, chapter: number, verse?: number) => void;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [testament, setTestament] = useState<"" | "OT" | "NT">("");
  const [page, setPage] = useState(1);
  const [state, setState] = useState<State>({ status: "idle" });
  const [more, setMore] = useState<SearchResponse["results"]>([]);

  const q = query.trim();
  const reference = useMemo(() => parseReference(q), [q]);
  const books = useMemo(() => (q && !/\d/.test(q.replace(/^[1-3]\s*/, "")) ? matchBooks(q, 4) : []), [q]);
  // A full reference ("John 3") needs no keyword search; words do.
  const wantsSearch = q.length >= 3 && !(reference?.chapter && /\d/.test(q));
  const words = useMemo(() => q.split(/\s+/).filter((w) => w.length > 1), [q]);

  useEffect(() => {
    if (!wantsSearch) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState({ status: "loading" });
      try {
        const params = new URLSearchParams({ t: translation.short, q, page: String(page) });
        if (testament) params.set("testament", testament);
        const res = await fetch(`/api/bible/search?${params}`, { signal: controller.signal });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Search failed");
        setState({ status: "done", data: body as SearchResponse, query: q });
        setMore((prev) => (page === 1 ? (body as SearchResponse).results : [...prev, ...(body as SearchResponse).results]));
      } catch (error) {
        if ((error as Error).name !== "AbortError") setState({ status: "error", message: (error as Error).message });
      }
    }, page === 1 ? 300 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, wantsSearch, translation.short, testament, page]);

  const setQ = (value: string) => {
    setQuery(value);
    setPage(1);
  };
  const setT = (t: "" | "OT" | "NT") => {
    setTestament(t);
    setPage(1);
  };

  const data = state.status === "done" ? state.data : null;
  const results = wantsSearch ? more : [];
  const loading = wantsSearch && state.status === "loading";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dismissOnOutsideClick
        className="top-[max(1rem,8svh)] flex max-h-[min(40rem,calc(100svh-2rem))] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl sm:p-0 [&>button:last-child]:hidden"
      >
        <DialogTitle className="sr-only">Search the Bible</DialogTitle>
        <DialogDescription className="sr-only">Type a reference like John 3:16, a book, or any words</DialogDescription>
        <CommandPrimitive shouldFilter={false} loop className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center gap-3 border-b px-4">
            {loading ? (
              <Loader2 className="size-5 shrink-0 animate-spin text-muted-foreground" aria-label="Searching" />
            ) : (
              <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            )}
            <CommandPrimitive.Input
              value={query}
              onValueChange={setQ}
              autoFocus
              placeholder="John 3:16, Psalm 23, or words like “peace”…"
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
            {query ? (
              <button type="button" onClick={() => setQ("")} aria-label="Clear" className="flex size-8 items-center justify-center rounded-full hover:bg-muted">
                <X className="size-4" />
              </button>
            ) : (
              <button type="button" onClick={() => onOpenChange(false)} className="rounded-md border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                ESC
              </button>
            )}
          </div>

          <CommandPrimitive.List className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-2">
            {/* ---------- Nothing typed: suggestions ---------- */}
            {!q && (
              <CommandPrimitive.Group heading="Popular passages" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
                <div className="grid grid-cols-1 sm:grid-cols-2">
                  {POPULAR.map((p) => (
                    <CommandPrimitive.Item key={p.label} value={p.label} onSelect={() => onGo(p.book, p.chapter, p.verse)} className={ITEM}>
                      <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      <span className="font-medium">{p.label}</span>
                    </CommandPrimitive.Item>
                  ))}
                </div>
                <p className="px-3 pt-3 pb-1 text-xs text-muted-foreground">
                  Tip: type a reference (“1 cor 13”, “jn 3:16-18”) or any words to search every verse in the {translation.short}.
                </p>
              </CommandPrimitive.Group>
            )}

            {/* ---------- Jump to a reference ---------- */}
            {reference?.chapter && (
              <CommandPrimitive.Group heading="Go to" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
                <CommandPrimitive.Item
                  value="go-reference"
                  onSelect={() => onGo(reference.book.id, reference.chapter!, reference.verse)}
                  className={ITEM}
                >
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span className="flex-1 font-semibold">
                    {formatReference(reference.book, reference.chapter, reference.verse, reference.verseEnd)}
                  </span>
                  <CornerDownLeft className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
                </CommandPrimitive.Item>
              </CommandPrimitive.Group>
            )}

            {/* ---------- Books ---------- */}
            {books.length > 0 && (
              <CommandPrimitive.Group heading="Books" className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
                {books.map((b) => (
                  <CommandPrimitive.Item key={b.id} value={`book-${b.id}`} onSelect={() => onGo(b.id, 1)} className={ITEM}>
                    <BookMarked className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="flex-1 font-medium">{b.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {b.chapters} chapter{b.chapters === 1 ? "" : "s"} · {b.testament === "OT" ? "Old" : "New"} Testament
                    </span>
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            )}

            {/* ---------- Verses ---------- */}
            {wantsSearch && (
              <div className="mt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {data ? `${data.total.toLocaleString()} verse${data.total === 1 ? "" : "s"} in the ${translation.short}` : "Verses"}
                  </span>
                  {data && data.counts.OT + data.counts.NT > 0 && (
                    <div className="flex gap-1">
                      {(
                        [
                          ["", "All", data.counts.OT + data.counts.NT],
                          ["OT", "Old", data.counts.OT],
                          ["NT", "New", data.counts.NT],
                        ] as const
                      ).map(([t, label, n]) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setT(t)}
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
                            testament === t ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {label} <span className="tabular-nums opacity-70">{n}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {state.status === "error" && <p className="px-3 py-6 text-center text-sm text-destructive">{state.message}</p>}
                {state.status === "loading" && !results.length && (
                  <div className="grid gap-2 px-3 py-2" aria-hidden>
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-12 animate-pulse rounded-xl bg-muted" />
                    ))}
                  </div>
                )}
                {data && data.total === 0 && (
                  <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                    No verses contain “{q}”. Try fewer or different words.
                  </p>
                )}

                {results.map((r) => {
                  const b = bookById(r.book)!;
                  return (
                    <CommandPrimitive.Item
                      key={`${r.book}-${r.chapter}-${r.verse}`}
                      value={`v-${r.book}-${r.chapter}-${r.verse}`}
                      onSelect={() => onGo(r.book, r.chapter, r.verse)}
                      className={cn(ITEM, "flex-col gap-1")}
                    >
                      <span className="text-xs font-semibold text-primary">{formatReference(b, r.chapter, r.verse)}</span>
                      <span className="font-display text-[15px] leading-relaxed text-foreground/90">
                        <Highlight text={r.text} words={words} />
                      </span>
                    </CommandPrimitive.Item>
                  );
                })}

                {data && results.length < data.total && (
                  <button
                    type="button"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={loading}
                    className="mx-auto mt-2 mb-1 flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-60"
                  >
                    {loading ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
                    Show more ({(data.total - results.length).toLocaleString()} left)
                  </button>
                )}
              </div>
            )}

            {q && !reference?.chapter && !books.length && !wantsSearch && (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">Keep typing…</p>
            )}
          </CommandPrimitive.List>

          <div className="hidden items-center gap-4 border-t px-4 py-2 text-[11px] text-muted-foreground sm:flex">
            <span>↑↓ to move</span>
            <span>Enter to open</span>
            <span>Esc to close</span>
            <span className="ml-auto">{translation.name}</span>
          </div>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  );
}
