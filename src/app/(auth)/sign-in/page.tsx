import type { Metadata } from "next";
import { Suspense } from "react";
import { AppTitle } from "@/components/shell/app-title";
import { Button, Label, Skeleton } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { safeNextPath } from "@/lib/auth/rules";
import { missingSignInSettings } from "@/lib/config/env-schema";
import { SignInForm, SignInProblem } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="flex min-h-dvh flex-col justify-between gap-64 px-16 py-40 tablet:px-40">
      <AppTitle size="lg" />
      <div className="flex w-full max-w-dialog flex-col gap-24">
        <div className="flex flex-col gap-8">
          <Label>Private · by invitation</Label>
          <h1 className="text-page">Sign in</h1>
        </div>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <SignInPanel searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="font-mono text-label uppercase text-ink-meta">
        Human-led. Artificially staffed. Questionably supervised.
      </p>
    </main>
  );
}

async function SignInPanel({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined);

  if (error === "no-access") {
    return (
      <div className="flex flex-col gap-24">
        <SignInProblem error={error} />
        <form action={signOut}>
          <Button type="submit" variant="primary">
            Sign out
          </Button>
        </form>
      </div>
    );
  }

  // Without configuration a code can't be sent, so don't offer a form that can only fail.
  if (error === "config") {
    const missing = missingSignInSettings({
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      APP_OWNER_EMAIL: process.env.APP_OWNER_EMAIL,
    });
    return (
      <div className="flex flex-col gap-16">
        <SignInProblem error={error} />
        {missing.length > 0 && (
          <div className="flex flex-col gap-8">
            <Label>Not set on this deployment</Label>
            <ul className="flex flex-col gap-4">
              {missing.map((name) => (
                <li key={name} className="font-mono text-meta text-ink">
                  {name}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-24">
      {error && <SignInProblem error={error} />}
      <SignInForm next={next} />
    </div>
  );
}
