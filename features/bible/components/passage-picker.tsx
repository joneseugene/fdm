"use client";

import { useState } from "react";
import { ArrowLeft, Search } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/utils/twMerge";
import { BOOKS, bookById, matchBooks, type Book, type Testament } from "../books";

/**
 * Choose a passage: Old/New Testament, filter books by typing, then tap a
 * chapter. Opens on the current book's testament with it highlighted.
 */
export function PassagePicker({
  open,
  onOpenChange,
  currentBook,
  currentChapter,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBook: string;
  currentChapter: number;
  onPick: (book: string, chapter: number) => void;
}) {
  const current = bookById(currentBook)!;
  const [testament, setTestament] = useState<Testament>(current.testament);
  const [filter, setFilter] = useState("");
  const [book, setBook] = useState<Book | null>(null);

  const reset = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setBook(null);
      setFilter("");
      setTestament(current.testament);
    }
  };

  const books = filter.trim() ? matchBooks(filter, 66) : BOOKS.filter((b) => b.testament === testament);
  // One-chapter books open straight away.
  const choose = (b: Book) => (b.chapters === 1 ? onPick(b.id, 1) : setBook(b));

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent dismissOnOutsideClick className="flex max-h-[min(44rem,calc(100svh-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl sm:p-0">
        <div className="border-b p-4 pr-14">
          {book ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setBook(null)} className="flex size-8 items-center justify-center rounded-full hover:bg-muted" aria-label="Back to books">
                <ArrowLeft className="size-4" />
              </button>
              <DialogTitle className="font-display text-xl">{book.name}</DialogTitle>
              <DialogDescription className="sr-only">Choose a chapter</DialogDescription>
            </div>
          ) : (
            <div className="grid gap-3">
              <DialogTitle className="font-display text-xl">Choose a book</DialogTitle>
              <DialogDescription className="sr-only">Pick a book of the Bible, then a chapter</DialogDescription>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-full bg-muted p-1" role="tablist">
                  {(["OT", "NT"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      role="tab"
                      aria-selected={!filter && testament === t}
                      onClick={() => {
                        setTestament(t);
                        setFilter("");
                      }}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                        !filter && testament === t ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t === "OT" ? "Old Testament" : "New Testament"}
                    </button>
                  ))}
                </div>
                <label className="relative min-w-40 flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <input
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && books[0] && choose(books[0])}
                    placeholder="Find a book…"
                    aria-label="Find a book"
                    className="h-9 w-full rounded-full border bg-card pr-3 pl-9 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
          {book ? (
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
              {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => {
                const isCurrent = book.id === currentBook && c === currentChapter;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onPick(book.id, c)}
                    className={cn(
                      "flex aspect-square items-center justify-center rounded-xl border text-sm font-semibold tabular-nums transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary/10",
                      isCurrent && "border-primary bg-primary text-primary-foreground hover:bg-primary",
                    )}
                    aria-current={isCurrent ? "page" : undefined}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          ) : books.length ? (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {books.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => choose(b)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted",
                    b.id === currentBook && "bg-primary/15 font-semibold",
                  )}
                >
                  <span className="truncate">{b.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{b.chapters}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="p-8 text-center text-sm text-muted-foreground">No book matches “{filter}”.</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
