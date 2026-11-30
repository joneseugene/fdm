"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Headphones, Languages, Search } from "lucide-react";

import { biblePath, DEFAULT_TRANSLATION, parseReference, POPULAR } from "@/features/bible/books";

/**
 * Home page invitation to the Bible reader: one search box (a reference
 * jumps straight to it; words open the search), popular passages, and the
 * reader's highlights.
 */
export function BibleSection() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return router.push("/bible");
    const ref = parseReference(q);
    if (ref?.chapter) return router.push(biblePath(DEFAULT_TRANSLATION, ref.book.id, ref.chapter, ref.verse));
    router.push(`/bible?q=${encodeURIComponent(q)}`);
  };

  return (
    <section id="bible" className="relative overflow-hidden bg-foreground py-20 text-background sm:py-28">
      {/* Soft gold glow */}
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-background/10 px-4 py-1.5 text-xs font-semibold tracking-widest text-primary uppercase">
            <BookOpen className="size-3.5" aria-hidden /> Holy Bible
          </span>
          <h2 className="mt-5 font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            Read the Word, wherever you are
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-background/75 sm:text-lg">
            Open any book and chapter, or search every verse for the words on your heart.
          </p>

          <form onSubmit={submit} className="mt-8 flex max-w-xl items-center gap-2 rounded-full bg-background p-1.5 pl-5 shadow-glow">
            <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="John 3:16 or “love one another”"
              aria-label="Search the Bible"
              className="h-11 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-transform hover:scale-105"
            >
              <span className="hidden sm:inline">Search</span>
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-2">
            {POPULAR.slice(0, 6).map((p) => (
              <Link
                key={p.label}
                href={biblePath(DEFAULT_TRANSLATION, p.book, p.chapter, p.verse)}
                className="rounded-full border border-background/20 px-3.5 py-1.5 text-sm font-medium text-background/85 transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                {p.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          {[
            { icon: BookOpen, title: "66 books, 1,189 chapters", text: "Pick any passage in two taps." },
            { icon: Languages, title: "7 translations", text: "BSB, KJV, WEB and more — and French (LSG)." },
            { icon: Headphones, title: "Listen along", text: "Every chapter read aloud in the BSB." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 rounded-2xl border border-background/10 bg-background/5 p-5 backdrop-blur">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-0.5 text-sm text-background/65">{text}</p>
              </div>
            </div>
          ))}
          <Link
            href="/bible"
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-primary/50 px-5 py-4 text-sm font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground sm:col-span-3 lg:col-span-1"
          >
            Open the Bible <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
