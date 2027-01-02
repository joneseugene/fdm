"use client";

import { useState } from "react";
import Image from "next/image";
import { CalendarDays, Play, UserRound } from "lucide-react";

import { PlayerModal } from "@/components/LiveModal";
import type { ImageAsset, Recording } from "@/features/content/schemas";
import { toVideoEmbed, videoThumbnail } from "@/lib/embed";
import { cn } from "@/utils/twMerge";
import { longDate, shortDate } from "../format";

const CARD_SIZES = "(min-width: 1280px) 400px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, calc(100vw - 2rem)";

/** Past services as cards; a click plays the video in a pop-up. */
export function RecordingGrid({
  recordings,
  poster,
  className,
}: {
  recordings: Recording[];
  /** Shown behind videos that have no thumbnail (Facebook). */
  poster: ImageAsset;
  className?: string;
}) {
  const [playing, setPlaying] = useState<Recording | null>(null);
  const embed = playing ? toVideoEmbed(playing.videoUrl) : null;

  return (
    <>
      <ul className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", className)}>
        {recordings.map((r, i) => (
          <li key={`${r.videoUrl}-${i}`}>
            <RecordingCard recording={r} poster={poster} onPlay={() => setPlaying(r)} />
          </li>
        ))}
      </ul>
      {playing && embed && (
        <PlayerModal
          embed={embed}
          title={playing.title}
          subtitle={[longDate(playing.date), playing.speaker].filter(Boolean).join(", ")}
          onClose={() => setPlaying(null)}
        />
      )}
    </>
  );
}

function RecordingCard({ recording, poster, onPlay }: { recording: Recording; poster: ImageAsset; onPlay: () => void }) {
  const thumb = videoThumbnail(recording.videoUrl);
  const source = toVideoEmbed(recording.videoUrl)?.kind.startsWith("youtube") ? "YouTube" : "Facebook";

  return (
    <button
      type="button"
      onClick={onPlay}
      className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-left shadow-soft transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      aria-label={`Watch ${recording.title}, ${longDate(recording.date)}`}
    >
      <div className="relative aspect-video overflow-hidden bg-foreground">
        {thumb ? (
          <Image src={thumb} alt="" fill sizes={CARD_SIZES} className="object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <>
            <Image
              src={poster.src}
              alt=""
              fill
              sizes={CARD_SIZES}
              placeholder={poster.blurDataURL ? "blur" : "empty"}
              blurDataURL={poster.blurDataURL || undefined}
              className="object-cover opacity-40 transition duration-500 group-hover:scale-105"
            />
            <span className="absolute inset-x-0 bottom-0 p-4 font-display text-lg font-semibold leading-snug text-background line-clamp-2">
              {recording.title}
            </span>
          </>
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent" aria-hidden />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110">
            <Play className="size-6 translate-x-0.5 fill-current" aria-hidden />
          </span>
        </span>
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm">
          {shortDate(recording.date)}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-foreground/70 px-2.5 py-1 text-[11px] font-medium text-background">
          {source}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="font-display text-lg font-semibold leading-snug text-foreground line-clamp-2">{recording.title}</h3>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden /> {longDate(recording.date)}
          </span>
          {recording.speaker && (
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-3.5" aria-hidden /> {recording.speaker}
            </span>
          )}
        </div>
        {recording.desc && <p className="text-sm text-muted-foreground line-clamp-3">{recording.desc}</p>}
      </div>
    </button>
  );
}
