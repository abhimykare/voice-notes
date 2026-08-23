import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { DiaryDayPager } from "@/features/memories/components/diary-day-pager";
import { MemoryDetail } from "@/features/memories";
import type { MemoryEntry } from "@/features/memories/types";
import { ApiError } from "@/lib/api/errors";
import { getServerSession } from "@/lib/auth/session";
import { findAdjacentDiaryDays, getMemory } from "@/lib/memories/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your diary page",
  robots: { index: false, follow: false },
};

export default async function PrivateMemoryPage({
  params,
}: PageProps<"/app/memories/[id]">) {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in?next=/app");
  }

  const { id } = await params;

  let entry: MemoryEntry;

  try {
    const memory = await getMemory(session.user.id, id);
    entry = {
      diaryDate: memory.diaryDate,
      emotionTags: memory.emotionTags,
      id: memory.id,
      sections: memory.sections,
      location: memory.location?.label || "Private location",
      mood: memory.mood,
      recordedAt: new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(memory.recordedAt)),
      summary: memory.summary,
      tags: memory.tags,
      title: memory.title,
      transcript: memory.refinedTranscript || memory.rawTranscript,
    };
  } catch (error) {
    if (error instanceof ApiError && error.code === "MEMORY_NOT_FOUND") {
      notFound();
    }

    throw error;
  }

  const adjacent = entry.diaryDate
    ? await findAdjacentDiaryDays(session.user.id, entry.diaryDate)
    : {};

  return (
    <MemoryDetail backHref="/app?view=memories" memory={entry} mutable>
      <DiaryDayPager adjacent={adjacent} />
    </MemoryDetail>
  );
}
