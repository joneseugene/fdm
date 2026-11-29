"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Clock, KeyRound, Mail, MailCheck, ShieldAlert } from "lucide-react";

import { PasswordInput } from "@/components/admin/password-input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { routes } from "@/config/routes";
import { useAction } from "@/hooks/use-action";
import { changePasswordAction, requestPasswordResetAction, resetPasswordAction } from "../actions";
import { AuthHeading, IconInput, PasswordChecklist } from "./auth-ui";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  type ChangePasswordValues,
  type ForgotPasswordValues,
  type ResetPasswordValues,
} from "../schemas";

const PASSWORD_HINT = "At least 8 characters, with a letter and a number.";

const BIG = "h-11 rounded-xl bg-card";
const RESEND_AFTER_SECONDS = 30;

const BackToSignIn = () => (
  <Link
    href={routes.login}
    className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
  >
    <ArrowLeft className="size-4" aria-hidden /> Back to sign in
  </Link>
);

/** A countdown: `start(seconds)` begins it; returns the seconds left. */
function useCountdown() {
  const [clock, setClock] = useState({ until: 0, now: 0 });
  useEffect(() => {
    if (clock.until <= Date.now()) return;
    const t = setInterval(() => setClock((c) => ({ ...c, now: Date.now() })), 500);
    return () => clearInterval(t);
  }, [clock.until]);
  const start = (seconds: number) => {
    const now = Date.now();
    setClock({ until: now + seconds * 1000, now });
  };
  return [Math.max(0, Math.ceil((clock.until - clock.now) / 1000)), start] as const;
}

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resendIn, startCountdown] = useCountdown();
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const request = useAction(requestPasswordResetAction, {
    form,
    onSuccess: (_, input) => {
      setSentTo(input.email);
      startCountdown(RESEND_AFTER_SECONDS);
    },
  });

  if (sentTo) {
    return (
      <div className="grid gap-8">
        <AuthHeading
          icon={MailCheck}
          title="Check your inbox"
          description={
            <>
              If an account exists for <strong className="font-semibold text-foreground">{sentTo}</strong>, we&apos;ve
              sent a link to choose a new password.
            </>
          }
        />
        <ul className="grid gap-3 rounded-2xl border bg-card p-4 text-sm">
          <li className="flex gap-3">
            <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>The link works for 30 minutes and only once.</span>
          </li>
          <li className="flex gap-3">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span>
              Not there? Look in <strong className="font-semibold">Spam</strong> or <strong className="font-semibold">Promotions</strong>, and
              mark it “Not spam” so the next one arrives normally.
            </span>
          </li>
        </ul>
        <div className="grid gap-3">
          <Button
            variant="outline"
            size="lg"
            className="h-11 rounded-xl"
            disabled={resendIn > 0}
            loading={request.pending}
            onClick={() => request.run({ email: sentTo })}
          >
            {request.pending ? "Sending…" : resendIn > 0 ? `Resend link in ${resendIn}s` : "Resend link"}
          </Button>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Use a different email
          </button>
        </div>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <AuthHeading
        icon={KeyRound}
        title="Forgot your password?"
        description="Enter the email you sign in with and we'll send you a link to choose a new one."
      />
      <Form {...form}>
        <form noValidate className="grid gap-5" onSubmit={form.handleSubmit((v) => request.run(v))}>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <IconInput
                    icon={Mail}
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    autoFocus
                    className={BIG}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" size="lg" className="h-11 rounded-xl text-base" loading={request.pending}>
            {request.pending ? "Sending…" : "Send reset link"}
          </Button>
        </form>
      </Form>
      <BackToSignIn />
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });
  const reset = useAction(resetPasswordAction, { form, onSuccess: () => setDone(true) });
  const [password, confirm] = useWatch({ control: form.control, name: ["password", "confirmPassword"] });

  if (done) {
    return (
      <div className="grid gap-6">
        <AuthHeading
          icon={CheckCircle2}
          title="Password updated"
          description="For your safety you've been signed out on every device. Sign in with your new password."
        />
        <Button asChild size="lg" className="h-11 rounded-xl text-base">
          <Link href={routes.login}>Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form noValidate className="grid gap-5" onSubmit={form.handleSubmit((v) => reset.run(v))}>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New password</FormLabel>
              <FormControl>
                <PasswordInput withIcon autoComplete="new-password" autoFocus className={BIG} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm password</FormLabel>
              <FormControl>
                <PasswordInput withIcon autoComplete="new-password" className={BIG} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <PasswordChecklist password={password} confirm={confirm} />
        <Button type="submit" size="lg" className="h-11 rounded-xl text-base" loading={reset.pending}>
          {reset.pending ? "Saving…" : "Set new password"}
        </Button>
      </form>
    </Form>
  );
}

export function ChangePasswordForm() {
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const change = useAction(changePasswordAction, {
    form,
    successMessage: "Password changed. Other devices have been signed out.",
    onSuccess: () => form.reset(),
  });

  return (
    <Form {...form}>
      <form noValidate className="grid max-w-md gap-4" onSubmit={form.handleSubmit((v) => change.run(v))}>
        <FormField
          control={form.control}
          name="currentPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Current password</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="current-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New password</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormDescription>{PASSWORD_HINT}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm new password</FormLabel>
              <FormControl>
                <PasswordInput autoComplete="new-password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" loading={change.pending} className="w-fit">
          {change.pending ? "Saving…" : "Change password"}
        </Button>
      </form>
    </Form>
  );
}
