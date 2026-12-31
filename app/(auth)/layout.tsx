import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Toaster } from "@/components/ui/sonner";
import { getSiteContent } from "@/features/content/server/service";
import { HERO_SIZES_SIGN_IN } from "@/lib/images";

/**
 * Sign-in, password recovery and joining. Wide screens: the ministry's hero
 * photo and a verse beside the form. Phones: just the form, logo on top.
 * Name, logo, photo and verse come from the website content.
 */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { site, hero, scriptures } = await getSiteContent();
  const verse = scriptures.items[0];

  return (
    <main className="admin-ui grid min-h-svh flex-1 bg-background lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      {/* ---------- Brand panel (wide screens) ---------- */}
      <aside className="relative hidden overflow-hidden bg-foreground lg:block">
        <Image
          src={hero.image.src}
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes={HERO_SIZES_SIGN_IN}
          placeholder={hero.image.blurDataURL ? "blur" : "empty"}
          blurDataURL={hero.image.blurDataURL || undefined}
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/50 to-foreground/20" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Link href="/" className="flex w-fit items-center gap-3 text-background">
            <Image src={site.logo.src} alt="" width={44} height={44} className="size-11 rounded-xl bg-background/95 object-contain p-1" />
            <span className="grid leading-tight">
              <span className="font-display text-lg font-semibold">{site.shortName}</span>
              <span className="text-xs text-background/70">{site.tagline}</span>
            </span>
          </Link>

          <div className="grid max-w-lg gap-6 text-background">
            {verse && (
              <figure className="grid gap-3">
                <blockquote className="font-display text-2xl leading-snug text-balance xl:text-3xl">{verse.text}</blockquote>
                <figcaption className="text-sm font-medium tracking-wide text-primary">— {verse.reference}</figcaption>
              </figure>
            )}
            <p className="text-sm text-background/60">Website admin for {site.name}</p>
          </div>
        </div>
      </aside>

      {/* ---------- Form ---------- */}
      <div className="flex min-h-svh flex-col bg-cream px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:bg-background">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 lg:invisible" aria-label={`${site.shortName} website`}>
            <Image src={site.logo.src} alt="" width={36} height={36} className="size-9 rounded-lg object-contain" />
            <span className="font-display font-semibold">{site.shortName}</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden /> Website
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          © {site.name}
        </p>
      </div>
      <Toaster position="top-center" />
    </main>
  );
}
