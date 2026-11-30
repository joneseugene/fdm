import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { LinkIcon, PartyPopper } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_LABELS } from "@/config/access";
import { routes } from "@/config/routes";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { JoinFlow } from "@/features/auth/components/join-flow";
import { displayName } from "@/features/users/schemas";
import { invitationFromToken } from "@/server/auth/invitations";

export const metadata: Metadata = { title: "Set up your account", robots: { index: false } };

/** Reached from the invitation email's link. */
export default function JoinPage({ searchParams }: PageProps<"/join">) {
  return (
    <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-xl" />}>
      <Join searchParams={searchParams} />
    </Suspense>
  );
}

async function Join({ searchParams }: Pick<PageProps<"/join">, "searchParams">) {
  const { token } = await searchParams;
  const user = typeof token === "string" ? await invitationFromToken(token).catch(() => null) : null;

  if (!user || typeof token !== "string") {
    return (
      <div className="grid gap-6">
        <AuthHeading
          icon={LinkIcon}
          title="This link doesn't work"
          description="It may have expired, been replaced by a newer email, or already been used. Ask your Super Admin to send you a new invitation."
        />
        <Button asChild variant="outline" size="lg" className="h-11 rounded-xl">
          <Link href={routes.login}>I already have an account</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <AuthHeading
        icon={PartyPopper}
        title={`Welcome, ${user.firstName || "there"}`}
        description="You've been invited to help manage the website. Choose a password to activate your account."
      />
      <JoinFlow
        token={token}
        invitation={{
          name: displayName({ ...user, otherName: null }),
          email: user.email,
          roleLabel: ROLE_LABELS[user.role],
          duty: user.churchRole,
        }}
      />
    </div>
  );
}
