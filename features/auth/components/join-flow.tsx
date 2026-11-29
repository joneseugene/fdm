"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { PasswordInput } from "@/components/admin/password-input";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAction } from "@/hooks/use-action";
import { acceptInvitationAction } from "../actions";
import { acceptInviteSchema, type AcceptInviteValues } from "../schemas";
import { PasswordChecklist } from "./auth-ui";

export type InvitationSummary = {
  name: string;
  email: string;
  roleLabel: string;
  duty: string | null;
};

/** Reached from the invitation email: choose a password to activate the account. */
export function JoinFlow({ token, invitation }: { token: string; invitation: InvitationSummary }) {
  const form = useForm<AcceptInviteValues>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });
  const accept = useAction(acceptInvitationAction, { form });
  const [password, confirm] = useWatch({ control: form.control, name: ["password", "confirmPassword"] });

  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-2xl border bg-card p-4 text-sm">
        <dt className="text-muted-foreground">Name</dt>
        <dd className="truncate font-medium">{invitation.name}</dd>
        <dt className="text-muted-foreground">Email</dt>
        <dd className="truncate font-medium">{invitation.email}</dd>
        <dt className="text-muted-foreground">Access</dt>
        <dd className="truncate font-medium">{invitation.roleLabel}</dd>
        {invitation.duty && (
          <>
            <dt className="text-muted-foreground">Duty</dt>
            <dd className="truncate font-medium">{invitation.duty}</dd>
          </>
        )}
      </dl>

      <Form {...form}>
        <form noValidate className="grid gap-4" onSubmit={form.handleSubmit((v) => accept.run(v))}>
          {/* Lets password managers save the login under the right email. */}
          <input type="email" name="username" autoComplete="username" value={invitation.email} readOnly hidden />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>New password</FormLabel>
                <FormControl>
                  <PasswordInput withIcon autoComplete="new-password" autoFocus className="h-11 rounded-xl bg-card" {...field} />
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
                  <PasswordInput withIcon autoComplete="new-password" className="h-11 rounded-xl bg-card" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <PasswordChecklist password={password} confirm={confirm} />

          <Button type="submit" size="lg" className="h-11 rounded-xl text-base" loading={accept.pending}>
            {accept.pending ? "Activating…" : "Activate my account"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
