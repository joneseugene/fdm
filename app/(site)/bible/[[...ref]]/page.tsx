import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { BibleReader, ReaderSkeleton } from "@/features/bible/components/bible-reader";
import { BibleHeader } from "@/features/bible/components/bible-header";
import { biblePath, bookById, DEFAULT_TRANSLATION, formatReference, translationById } from "@/features/bible/books";
import { getChapter } from "@/features/bible/server";
import { getSiteContent } from "@/features/content/server/service";

type Params = { ref?: string[] };

/** /bible, /bible/KJV, /bible/KJV/JHN, /bible/KJV/JHN/3 → translation, book, chapter. */
function resolve(ref: string[] = []) {
  const [t = DEFAULT_TRANSLATION, b = "JHN", c = "1"] = ref.map(decodeURIComponent);
  const translation = translationById(t);
  const book = bookById(b);
  const chapter = Number(c);
  if (!translation || !book || !Number.isInteger(chapter) || chapter < 1 || chapter > book.chapters || ref.length > 3) {
    return null;
  }
  return { translation, book, chapter, canonical: ref.length === 3 && ref[0] === translation.short && ref[1] === book.id };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = resolve((await params).ref);
  if (!r) return { title: "Bible" };
  const reference = formatReference(r.book, r.chapter);
  return {
    title: `${reference} (${r.translation.short}) · Bible`,
    description: `Read ${reference} in the ${r.translation.name}. Search the whole Bible by reference or keyword.`,
    alternates: { canonical: biblePath(r.translation.id, r.book.id, r.chapter) },
  };
}

export default function BiblePage({ params }: { params: Promise<Params> }) {
  return (
    <div className="min-h-svh bg-background">
      <Suspense fallback={<div className="h-16 border-b" />}>
        <Header />
      </Suspense>
      <Suspense fallback={<ReaderSkeleton />}>
        <Reader params={params} />
      </Suspense>
    </div>
  );
}

async function Header() {
  const { site } = await getSiteContent();
  return <BibleHeader name={site.shortName} logo={site.logo} />;
}

async function Reader({ params }: { params: Promise<Params> }) {
  const { ref } = await params;
  const r = resolve(ref);
  if (!r) notFound();
  // Short or lower-case links (/bible, /bible/kjv/jhn/3) settle on one address.
  if (ref?.length && !r.canonical) redirect(biblePath(r.translation.id, r.book.id, r.chapter));

  const chapter = await getChapter(r.translation, r.book.id, r.chapter);
  if (!chapter) notFound();

  return (
    <BibleReader
      translationId={r.translation.id}
      bookId={r.book.id}
      chapterNumber={r.chapter}
      chapter={chapter}
      isDefault={!ref?.length}
    />
  );
}
