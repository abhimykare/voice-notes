import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AuthCard } from "@/features/auth";
import { getAuthProviderAvailability } from "@/lib/auth/provider-availability";
import { getServerSession } from "@/lib/auth/session";

// ==> rendered per request so the session check and provider availability reflect the live configuration
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create your memory space",
  description: "Create a private MemoraVoice AI voice diary.",
  robots: { index: false, follow: false },
};

export default async function SignUpPage() {
  const session = await getServerSession();

  if (session) {
    redirect("/app");
  }

  return (
    <AuthCard initialMode="register" providers={getAuthProviderAvailability()} />
  );
}
