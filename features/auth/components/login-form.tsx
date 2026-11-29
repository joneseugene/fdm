"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Info, Mail } from "lucide-react";

import { PasswordInput } from "@/components/admin/password-input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { routes } from "@/config/routes";
import { useAction } from "@/hooks/use-action";
import { signInAction } from "../actions";
import { loginSchema, type LoginValues } from "../schemas";
import { FormAlert, IconInput } from "./auth-ui";

export function LoginForm({ next }: { next?: string }) {
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true, next },
  });
  const signIn = useAction(signInAction, {
    toastErrors: false,
    onError: (e) => {
      form.setValue("password", "");
      form.setFocus("password");
      form.setError("root", { message: e.message });
    },
  });
  const rootError = form.formState.errors.root?.message;

  return (
    <Form {...form}>
      <form noValidate className="grid gap-5" onSubmit={form.handleSubmit((v) => signIn.run(v))}>
        {next && !rootError && (
          <p className="flex items-center gap-2 rounded-xl border bg-muted/50 p-3 text-sm text-muted-foreground">
            <Info className="size-4 shrink-0" aria-hidden /> Sign in to continue where you left off.
          </p>
        )}
        {rootError && <FormAlert>{rootError}</FormAlert>}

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
                  className="h-11 rounded-xl bg-card"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Password</FormLabel>
                <Link
                  href={routes.forgotPassword}
                  className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <FormControl>
                <PasswordInput withIcon autoComplete="current-password" placeholder="Your password" className="h-11 rounded-xl bg-card" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="remember"
          render={({ field }) => (
            <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm select-none">
              <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />
              Keep me signed in for 30 days
            </label>
          )}
        />

        <Button type="submit" size="lg" className="h-11 rounded-xl text-base" loading={signIn.pending}>
          {signIn.pending ? "Signing in…" : (
            <>
              Sign in <ArrowRight />
            </>
          )}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          New here? Accounts are by invitation. Ask your Super Admin to invite you.
        </p>
      </form>
    </Form>
  );
}
