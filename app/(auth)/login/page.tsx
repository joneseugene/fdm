import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AuthHeading } from "@/features/auth/components/auth-heading";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="grid gap-8">
      <AuthHeading title="Welcome back" description="Sign in to manage the website, messages and your team." />
      <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
        <LoginFormWithRedirect searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function LoginFormWithRedirect({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
