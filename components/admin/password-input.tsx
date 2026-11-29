"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/utils/twMerge";

/**
 * Password field with a show/hide toggle and a Caps Lock warning.
 * `withIcon` adds a lock on the left (sign-in pages).
 */
export const PasswordInput = forwardRef<HTMLInputElement, React.ComponentProps<typeof Input> & { withIcon?: boolean }>(
  function PasswordInput({ className, withIcon, onKeyUp, onKeyDown, onBlur, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const [capsLock, setCapsLock] = useState(false);
    const checkCaps = (e: React.KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);

    return (
      <div className="grid gap-1.5">
        <div className="relative">
          {withIcon && (
            <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          )}
          <Input
            ref={ref}
            type={visible ? "text" : "password"}
            className={cn("pr-11", withIcon && "pl-9", className)}
            onKeyUp={(e) => {
              checkCaps(e);
              onKeyUp?.(e);
            }}
            onKeyDown={(e) => {
              checkCaps(e);
              onKeyDown?.(e);
            }}
            onBlur={(e) => {
              setCapsLock(false);
              onBlur?.(e);
            }}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {capsLock && (
          <p role="status" className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Caps Lock is on
          </p>
        )}
      </div>
    );
  },
);
