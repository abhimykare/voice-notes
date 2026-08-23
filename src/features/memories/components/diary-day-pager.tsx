import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import type { AdjacentDiaryDays } from "@/lib/memories/repository";

interface DiaryDayPagerProps {
  adjacent: AdjacentDiaryDays;
}

const dayFormatter = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  weekday: "short",
});

function label(diaryDate: string) {
  return dayFormatter.format(new Date(`${diaryDate}T00:00:00`));
}

/** ==> turns to the previous or next written day, the way you would turn a page */
export function DiaryDayPager({ adjacent }: DiaryDayPagerProps) {
  return (
    <nav
      aria-label="Move between diary days"
      className="mt-6 grid grid-cols-2 gap-3"
    >
      {adjacent.previous ? (
        <Link
          className="group flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-surface px-4 transition hover:border-accent/35 hover:bg-surface-muted"
          href={`/app/memories/${adjacent.previous.id}`}
          rel="prev"
        >
          <ChevronLeft
            aria-hidden="true"
            className="shrink-0 text-muted transition group-hover:text-accent"
            size={18}
          />
          <span className="min-w-0">
            <span className="block text-[0.65rem] font-bold tracking-[0.12em] text-muted uppercase">
              Earlier day
            </span>
            <span className="mt-0.5 block truncate text-sm font-semibold">
              {label(adjacent.previous.diaryDate)}
            </span>
          </span>
        </Link>
      ) : (
        <span className="flex min-h-16 items-center justify-center rounded-2xl border border-dashed border-border px-4 text-center text-xs text-muted">
          This is your earliest page
        </span>
      )}

      {adjacent.next ? (
        <Link
          className="group flex min-h-16 items-center justify-end gap-3 rounded-2xl border border-border bg-surface px-4 text-right transition hover:border-accent/35 hover:bg-surface-muted"
          href={`/app/memories/${adjacent.next.id}`}
          rel="next"
        >
          <span className="min-w-0">
            <span className="block text-[0.65rem] font-bold tracking-[0.12em] text-muted uppercase">
              Later day
            </span>
            <span className="mt-0.5 block truncate text-sm font-semibold">
              {label(adjacent.next.diaryDate)}
            </span>
          </span>
          <ChevronRight
            aria-hidden="true"
            className="shrink-0 text-muted transition group-hover:text-accent"
            size={18}
          />
        </Link>
      ) : (
        <span className="flex min-h-16 items-center justify-center rounded-2xl border border-dashed border-border px-4 text-center text-xs text-muted">
          This is your latest page
        </span>
      )}
    </nav>
  );
}
