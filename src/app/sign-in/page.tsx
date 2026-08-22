import type { Metadata } from "next";

import { AuthCard } from "@/features/auth";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Return to your private MemoraVoice AI memory space.",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const callbackURL = next?.startsWith("/") && !next.startsWith("//") ? next : "/app";

  return <AuthCard callbackURL={callbackURL} initialMode="login" />;
}
