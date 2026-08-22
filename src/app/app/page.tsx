import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { MemoraVoiceExperience } from "@/features/dashboard";
import { getServerSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your memories",
  description: "Capture, revisit, and reflect on your private voice memories.",
  robots: { index: false, follow: false },
};

export default async function AppPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in?next=/app");
  }

  const { view } = await searchParams;

  return (
    <MemoraVoiceExperience
      initialView={view === "memories" || view === "settings" ? view : "home"}
      userId={session.user.id}
      userName={session.user.name || "Friend"}
    />
  );
}
