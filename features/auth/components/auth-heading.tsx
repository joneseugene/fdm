import type { LucideIcon } from "lucide-react";

/**
 * Title block of the sign-in, forgot-password, reset and join screens.
 * Not a client component: server pages pass it an icon (a component),
 * which can't cross into a "use client" module.
 */
export function AuthHeading({
  icon: Icon,
  title,
  description,
}: {
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      {Icon && (
        <span className="mb-2 flex size-12 items-center justify-center rounded-2xl border bg-card shadow-soft">
          <Icon className="size-5" aria-hidden />
        </span>
      )}
      <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">{title}</h1>
      {description && <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{description}</p>}
    </div>
  );
}
