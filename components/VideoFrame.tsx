import type { VideoEmbed } from "@/lib/embed";
import { cn } from "@/utils/twMerge";

/** The player URL asking it to start playing (used after a click, so browsers allow it). */
export function withAutoplay(embed: VideoEmbed): string {
  const url = new URL(embed.src);
  if (embed.kind === "facebook-video") url.searchParams.set("autoplay", "true");
  else if (embed.kind.startsWith("youtube")) url.searchParams.set("autoplay", "1");
  return url.toString();
}

/**
 * The live service player. Videos and channels are 16:9; a Facebook Page
 * feed is a tall column (Facebook caps it at 500px wide).
 */
export function VideoFrame({
  embed,
  title,
  lazy,
  autoplay,
  className,
}: {
  embed: VideoEmbed;
  title: string;
  lazy?: boolean;
  autoplay?: boolean;
  className?: string;
}) {
  const page = embed.kind === "facebook-page";
  return (
    <div className={cn(page ? "mx-auto h-[600px] w-full max-w-[500px] bg-card" : "aspect-video w-full bg-black", className)}>
      <iframe
        title={title}
        src={autoplay ? withAutoplay(embed) : embed.src}
        loading={lazy ? "lazy" : undefined}
        className="h-full w-full border-0"
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}
