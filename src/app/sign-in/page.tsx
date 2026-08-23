import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/features/auth";
import { getAuthProviderAvailability } from "@/lib/auth/provider-availability";
import { getServerSession } from "@/lib/auth/session";
import { safeCallbackPath } from "@/lib/auth/callback-path";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Return to your private MemoraVoice AI memory space.",
  robots: { index: false, follow: false },
};

export default async function SignInPage({
  searchParams,
}: PageProps<"/sign-in">) {
  const { next } = await searchParams;
  const callbackURL = safeCallbackPath(next);
  const session = await getServerSession();

  if (session) {
    redirect(callbackURL);
  }

  return (
    <AuthCard
      callbackURL={callbackURL}
      initialMode="login"
      providers={getAuthProviderAvailability()}
    />
  );
}
