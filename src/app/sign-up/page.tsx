import type { Metadata } from "next";

import { AuthCard } from "@/features/auth";

export const metadata: Metadata = {
  title: "Create your memory space",
  description: "Create a private MemoraVoice AI voice diary.",
  robots: { index: false, follow: false },
};

export default function SignUpPage() {
  return <AuthCard initialMode="register" />;
}
