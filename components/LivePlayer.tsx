"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";

import { VideoFrame } from "@/components/VideoFrame";
import type { ImageAsset } from "@/features/content/schemas";
import type { VideoEmbed } from "@/lib/embed";
import { HERO_SIZES } from "@/lib/images";
import { cn } from "@/utils/twMerge";

/**
 * Click-to-play facade for the live service. Facebook's and YouTube's players
 * download megabytes of script; loading them only when a visitor presses play
 * keeps the page (and its hero image) fast. After the click the player starts
 * by itself.
 */
export function LivePlayer({
  embed,
  title,
  poster,
  cta,
}: {
  embed: VideoEmbed;
  title: string;
  poster: ImageAsset;
  cta: string;
}) {
  const [playing, setPlaying] = useState(false);
  const page = embed.kind === "facebook-page";

  if (playing) return <VideoFrame embed={embed} title={title} autoplay />;

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      className={cn(
        "group relative flex w-full items-center justify-center overflow-hidden bg-foreground text-background",
        page ? "mx-auto h-[600px] max-w-[500px]" : "aspect-video",
      )}
      aria-label={`${cta}: ${title}`}
    >
      <Image
        src={poster.src}
        alt=""
        fill
        // Same sizes as the hero: reuses the copy already downloaded for it.
        sizes={HERO_SIZES}
        placeholder={poster.blurDataURL ? "blur" : "empty"}
        blurDataURL={poster.blurDataURL || undefined}
        className="object-cover opacity-50 transition duration-500 group-hover:scale-105 group-hover:opacity-40"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" aria-hidden />
      <span className="relative grid justify-items-center gap-4">
        <span className="relative flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform duration-300 group-hover:scale-110 sm:size-24">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/40 motion-reduce:hidden" aria-hidden />
          <Play className="relative size-8 translate-x-0.5 fill-current sm:size-10" aria-hidden />
        </span>
        <span className="text-sm font-semibold tracking-wide sm:text-base">{cta}</span>
      </span>
    </button>
  );
}
