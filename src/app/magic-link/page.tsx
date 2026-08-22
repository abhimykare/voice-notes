import type { Metadata } from "next";

import { AuthCard } from "@/features/auth";

export const metadata: Metadata = {
  title: "Email sign-in link",
  description: "Request a secure one-time link for your MemoraVoice AI space.",
  robots: { index: false, follow: false },
};

export default function MagicLinkPage() {
  return <AuthCard initialMode="magic-link" />;
}
