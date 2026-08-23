import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Mic } from "lucide-react";

import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { DiaryCalendar } from "@/features/memories/components/diary-calendar";
import { DiaryDayList } from "@/features/memories/components/diary-day-list";
import { getServerSession } from "@/lib/auth/session";
import { listDiaryDays } from "@/lib/memories/repository";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Diary calendar",
  description: "Browse the days you have written in your MemoraVoice AI diary.",
  robots: { index: false, follow: false },
};

export default async function DiaryCalendarPage() {
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in?next=/app/calendar");
  }

  const days = await listDiaryDays(session.user.id);
  const calendarDays = days.map((day) => ({
    diaryDate: day.diaryDate,
    entryCount: day.entryCount,
    href: `/app/memories/${day.id}`,
    mood: day.mood,
    title: day.title,
  }));

  return (
    <main className="app-canvas min-h-dvh px-4 py-5 pb-[calc(6rem+env(safe-area-inset-bottom))] text-foreground sm:px-7 sm:py-8 lg:px-10 lg:pb-12">
      <div className="mx-auto w-full max-w-4xl">
        <Link
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-strong transition hover:bg-surface-muted"
          href="/app?view=memories"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Back to your diary
        </Link>

        <header className="mt-5">
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-accent uppercase">
            Your story, day by day
          </p>
          <h1 className="display-heading mt-2 text-3xl font-semibold sm:text-4xl">
            Diary calendar
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted sm:text-base">
            Every day you speak into MemoraVoice becomes one page. Pick a day to
            open it.
          </p>
        </header>

        {days.length === 0 ? (
          <section className="mt-8 overflow-hidden rounded-2xl border border-dashed border-border bg-surface/70 px-6 py-12 text-center">
            <MemoryIllustration
              className="mx-auto mb-6 h-44 w-auto max-w-full rounded-2xl object-cover"
              variant="microphone"
            />
            <p className="text-lg font-semibold">No pages written yet.</p>
            <p className="mt-2 text-sm text-muted">
              Record your first entry and it will appear here.
            </p>
            <Link
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
              href="/app"
            >
              <Mic aria-hidden="true" size={16} />
              Start today’s page
            </Link>
          </section>
        ) : (
          <>
            <div className="mt-7">
              <DiaryCalendar days={calendarDays} />
            </div>
            <DiaryDayList days={days} />
          </>
        )}
      </div>
    </main>
  );
}
