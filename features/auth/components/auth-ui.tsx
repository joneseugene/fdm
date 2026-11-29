"use client";

import { forwardRef } from "react";
import { AlertCircle, Check, Circle, type LucideIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/utils/twMerge";

/** Shared pieces of the sign-in, forgot-password, reset and join screens. */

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

/** A tall input with an icon on the left. */
export const IconInput = forwardRef<HTMLInputElement, React.ComponentProps<typeof Input> & { icon: LucideIcon }>(
  function IconInput({ icon: Icon, className, ...props }, ref) {
    return (
      <div className="relative">
        <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input ref={ref} className={cn("pl-9", className)} {...props} />
      </div>
    );
  },
);

export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

/** Live checklist for a new password (same rules as the server). */
export function PasswordChecklist({ password, confirm }: { password: string; confirm: string }) {
  const checks = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "A letter", ok: /[A-Za-z]/.test(password) },
    { label: "A number", ok: /\d/.test(password) },
    { label: "Passwords match", ok: password.length > 0 && password === confirm },
  ];
  const score = checks.slice(0, 3).filter((c) => c.ok).length + (password.length >= 12 ? 1 : 0);
  const strength = ["Too weak", "Weak", "Fair", "Good", "Strong"][score];

  return (
    <div className="grid gap-2.5">
      <div className="grid gap-1.5">
        <div className="grid grid-cols-4 gap-1" aria-hidden>
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={cn(
                "h-1 rounded-full bg-muted transition-colors",
                score >= n && (score <= 1 ? "bg-destructive" : score === 2 ? "bg-amber-500" : "bg-emerald-500"),
              )}
            />
          ))}
        </div>
        {password && <p className="text-xs text-muted-foreground">Strength: {strength}</p>}
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs" aria-label="Password requirements">
        {checks.map((c) => (
          <li
            key={c.label}
            className={cn(
              "flex items-center gap-1.5 transition-colors",
              c.ok ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground",
            )}
          >
            {c.ok ? <Check className="size-3.5" aria-hidden /> : <Circle className="size-3" aria-hidden />}
            {c.label}
            <span className="sr-only">{c.ok ? "(done)" : "(not yet)"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
