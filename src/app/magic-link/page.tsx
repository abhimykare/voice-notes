import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/features/auth";
import { getAuthProviderAvailability } from "@/lib/auth/provider-availability";
import { getServerSession } from "@/lib/auth/session";

// ==> rendered per request so the session check and provider availability reflect the live configuration
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Email sign-in link",
  description: "Request a secure one-time link for your MemoraVoice AI space.",
  robots: { index: false, follow: false },
};

/** ==> this route only makes sense when email delivery is configured; otherwise it falls back to password sign-in */
export default async function MagicLinkPage() {
  const providers = getAuthProviderAvailability();

  if (!providers.magicLink) {
    redirect("/sign-in");
  }

  const session = await getServerSession();

  if (session) {
    redirect("/app");
  }

  return <AuthCard initialMode="magic-link" providers={providers} />;
}
