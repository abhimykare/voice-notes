import type { Metadata } from "next";

import { MemoraVoiceExperience } from "@/features/dashboard";

export const metadata: Metadata = {
  title: "Interactive demo",
  description: "Explore the MemoraVoice AI voice diary experience with sample memories.",
  robots: { index: false, follow: false },
};

export default async function DemoPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;

  return (
    <MemoraVoiceExperience
      demo
      initialView={view === "memories" || view === "settings" ? view : "home"}
      userName="Mira"
    />
  );
}
