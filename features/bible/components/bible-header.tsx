import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";

import type { ImageAsset } from "@/features/content/schemas";

/** Top of the Bible pages: back to the website, the ministry's logo. */
export function BibleHeader({ name, logo }: { name: string; logo: ImageAsset }) {
  return (
    <header className="border-b bg-cream">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5">
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" aria-hidden />
          <Image src={logo.src} alt="" width={28} height={28} className="size-7 shrink-0 rounded-md object-contain" />
          <span className="truncate font-display text-sm font-semibold">{name}</span>
        </Link>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
          <BookOpen className="size-4" aria-hidden /> Holy Bible
        </span>
      </div>
    </header>
  );
}
