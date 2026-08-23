import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { moodStyles } from "@/features/memories/data";
import type { DiaryDaySummary } from "@/lib/memories/repository";

interface DiaryDayListProps {
  days: readonly DiaryDaySummary[];
}

const dayFormatter = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  weekday: "long",
  year: "numeric",
});

/** ==> the written days as a readable list under the calendar, so the month is browsable without tapping cells */
export function DiaryDayList({ days }: DiaryDayListProps) {
  return (
    <section aria-labelledby="written-days-title" className="mt-8">
      <h2
        className="display-heading text-xl font-semibold sm:text-2xl"
        id="written-days-title"
      >
        Every day you have written
      </h2>
      <ol className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {days.map((day) => {
          const mood = moodStyles[day.mood];

          return (
            <li key={day.id}>
              <Link
                className="flex min-h-20 items-center gap-4 px-4 py-4 transition hover:bg-surface-muted/60 sm:px-6"
                href={`/app/memories/${day.id}`}
              >
                <span
                  aria-hidden="true"
                  className="mt-1 size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: mood.orb }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-muted">
                    {dayFormatter.format(new Date(`${day.diaryDate}T00:00:00`))}
                    {" · "}
                    {day.entryCount} {day.entryCount === 1 ? "entry" : "entries"}
                  </span>
                  <span className="mt-1 block truncate text-base font-semibold text-foreground">
                    {day.title}
                  </span>
                  {day.summary ? (
                    <span className="mt-1 line-clamp-2 block text-sm leading-6 text-muted">
                      {day.summary}
                    </span>
                  ) : null}
                </span>
                <ChevronRight aria-hidden="true" className="shrink-0 text-muted" size={18} />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
