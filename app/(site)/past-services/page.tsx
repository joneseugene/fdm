import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, History } from "lucide-react";

import { ScrollToTop } from "@/components/ScrollToTop";
import { SectionHeader } from "@/components/SectionHeader";
import { getSiteContent } from "@/features/content/server/service";
import { RecordingBrowser } from "@/features/recordings/components/recording-browser";
import { PAST_SERVICES_PATH, sortRecordings } from "@/features/recordings/format";

export async function generateMetadata(): Promise<Metadata> {
  const { recordings, site } = await getSiteContent();
  return {
    title: recordings.title || "Past Services",
    description: recordings.subtitle || `Watch recent services of ${site.name} again.`,
    alternates: { canonical: PAST_SERVICES_PATH },
  };
}

/** Every recorded service, searchable. Built from the cached site content. */
export default function PastServicesPage() {
  return (
    <div className="min-h-svh bg-background">
      <Suspense fallback={<div className="h-14 border-b bg-cream" />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const { site, hero, recordings } = await getSiteContent();
  if (!recordings.visible) notFound();
  const items = sortRecordings(recordings.items);

  return (
    <>
      <header className="border-b bg-cream">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5">
            <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" aria-hidden />
            <Image src={site.logo.src} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md object-contain" />
            <span className="truncate font-display text-sm font-semibold">{site.shortName}</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
            <History className="size-4" aria-hidden /> {recordings.title || "Past Services"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <SectionHeader eyebrow={recordings.eyebrow} title={recordings.title} subtitle={recordings.subtitle} />
        <div className="mt-12">
          {items.length ? (
            <RecordingBrowser recordings={items} poster={hero.image} />
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
              Recordings of our services will appear here. <Link href="/#live" className="font-medium text-foreground underline">Watch live</Link>
            </div>
          )}
        </div>
      </main>
      <ScrollToTop />
    </>
  );
}
