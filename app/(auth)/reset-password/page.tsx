import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, LinkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/routes";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { ResetPasswordForm } from "@/features/auth/components/password-forms";

export const metadata: Metadata = { title: "Set your password", robots: { index: false } };

/** Reached from a reset email. */
export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TokenForm searchParams={searchParams} />
    </Suspense>
  );
}

async function TokenForm({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) {
    return (
      <div className="grid gap-6">
        <AuthHeading
          icon={LinkIcon}
          title="This link is incomplete"
          description="Open the link from your email again, or request a new one."
        />
        <Button asChild size="lg" className="h-11 rounded-xl">
          <Link href={routes.forgotPassword}>Request a new link</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="grid gap-8">
      <AuthHeading icon={KeyRound} title="Choose a new password" description="You'll use it with your email to sign in." />
      <ResetPasswordForm token={token} />
    </div>
  );
}
