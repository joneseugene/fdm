import Link from "next/link";
import { ArrowRight, Quote } from "lucide-react";

import { biblePath, DEFAULT_TRANSLATION, parseReference } from "@/features/bible/books";

interface ScriptureCardProps {
  reference: string;
  text: string;
}

/** A verse card. When the reference is recognised, it opens the passage in the Bible reader. */
export function ScriptureCard({ reference, text }: ScriptureCardProps) {
  const ref = parseReference(reference);
  const href = ref?.chapter ? biblePath(DEFAULT_TRANSLATION, ref.book.id, ref.chapter, ref.verse) : null;
  return (
    <div className="group relative flex h-full flex-col rounded-2xl border border-border bg-card p-7 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow">
      <Quote className="h-8 w-8 text-primary" />
      <p className="mt-4 flex-1 font-display text-lg leading-relaxed text-foreground">{text}</p>
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">{reference}</p>
        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground/70 transition-colors after:absolute after:inset-0 after:rounded-2xl hover:text-foreground"
          >
            Read <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        )}
      </div>
    </div>
  );
}
