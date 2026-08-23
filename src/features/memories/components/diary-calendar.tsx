"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, NotebookPen } from "lucide-react";

import { moodStyles } from "@/features/memories/data";
import type { MemoryMood } from "@/features/memories/types";

export interface CalendarDay {
  /** ==> YYYY-MM-DD in the writer's own time zone */
  diaryDate: string;
  entryCount: number;
  /** ==> where the day's page lives; omitted when the day is only selectable in place */
  href?: string;
  mood: MemoryMood;
  title: string;
}

interface DiaryCalendarProps {
  days: readonly CalendarDay[];
  emptyHint?: string;
  /** ==> used instead of a link when the calendar filters a list in place, as the demo does */
  onSelectDay?: (day: CalendarDay) => void;
  /** ==> today's local date from the caller, so the server and browser agree on which cell is today */
  today?: string;
}

const weekdayLabels = [
  { full: "Sunday", short: "S" },
  { full: "Monday", short: "M" },
  { full: "Tuesday", short: "T" },
  { full: "Wednesday", short: "W" },
  { full: "Thursday", short: "T" },
  { full: "Friday", short: "F" },
  { full: "Saturday", short: "S" },
] as const;

function toDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function readMonth(dateKey: string) {
  const [year, month] = dateKey.split("-").map(Number);
  return { month: (month ?? 1) - 1, year: year ?? new Date().getFullYear() };
}

/**
 * ==> a real month grid of the days that have a diary page
 * ==> the month can be paged back and forth; days without an entry stay visible but inert
 */
export function DiaryCalendar({
  days,
  emptyHint = "No entry written on this day.",
  onSelectDay,
  today,
}: DiaryCalendarProps) {
  const todayKey =
    today ??
    toDateKey(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate(),
    );
  const [cursor, setCursor] = useState(() =>
    readMonth(days[0]?.diaryDate ?? todayKey),
  );

  const daysByDate = useMemo(
    () => new Map(days.map((day) => [day.diaryDate, day])),
    [days],
  );

  const grid = useMemo(() => {
    const firstWeekday = new Date(cursor.year, cursor.month, 1).getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

    return Array.from({ length: cellCount }, (_, index) => {
      const dayNumber = index - firstWeekday + 1;
      const inMonth = dayNumber > 0 && dayNumber <= daysInMonth;

      return {
        dateKey: inMonth
          ? toDateKey(cursor.year, cursor.month, dayNumber)
          : undefined,
        dayNumber,
        inMonth,
      };
    });
  }, [cursor]);

  const monthLabel = new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
  }).format(new Date(cursor.year, cursor.month, 1));
  const monthEntryCount = days.filter((day) =>
    day.diaryDate.startsWith(
      `${cursor.year}-${String(cursor.month + 1).padStart(2, "0")}`,
    ),
  ).length;

  const changeMonth = (step: number) => {
    setCursor((current) => {
      const next = new Date(current.year, current.month + step, 1);
      return { month: next.getMonth(), year: next.getFullYear() };
    });
  };

  return (
    <section aria-label={`Diary calendar for ${monthLabel}`} className="premium-surface rounded-2xl p-4 sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h2 className="display-heading text-xl font-semibold sm:text-2xl">
            {monthLabel}
          </h2>
          <p className="mt-1 text-xs font-semibold text-muted">
            {monthEntryCount} {monthEntryCount === 1 ? "day" : "days"} written
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            aria-label="Previous month"
            className="grid size-11 place-items-center rounded-xl border border-border text-muted transition hover:border-accent/35 hover:text-foreground"
            onClick={() => changeMonth(-1)}
            type="button"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="min-h-11 rounded-xl px-3 text-xs font-semibold text-accent transition hover:bg-accent-soft"
            onClick={() => setCursor(readMonth(todayKey))}
            type="button"
          >
            Today
          </button>
          <button
            aria-label="Next month"
            className="grid size-11 place-items-center rounded-xl border border-border text-muted transition hover:border-accent/35 hover:text-foreground"
            onClick={() => changeMonth(1)}
            type="button"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </header>

      <div className="mt-6 grid grid-cols-7 gap-1 sm:gap-2">
        {weekdayLabels.map((weekday) => (
          <span
            aria-hidden="true"
            className="py-2 text-center text-[0.65rem] font-bold text-muted uppercase"
            key={weekday.full}
          >
            {weekday.short}
          </span>
        ))}

        {grid.map((cell, index) => {
          if (!cell.inMonth || !cell.dateKey) {
            return (
              <span
                aria-hidden="true"
                className="aspect-square"
                key={`empty-${index}`}
              />
            );
          }

          const day = daysByDate.get(cell.dateKey);
          const isToday = cell.dateKey === todayKey;
          const cellClasses = `relative flex aspect-square flex-col items-center justify-center gap-1 rounded-lg text-sm transition sm:rounded-xl ${
            day
              ? "bg-accent-soft font-semibold text-foreground hover:bg-accent hover:text-accent-contrast"
              : "bg-surface-muted/40 text-muted"
          } ${isToday ? "ring-2 ring-accent ring-offset-2 ring-offset-[color:var(--surface)]" : ""}`;
          const label = day
            ? `${day.title} — ${cell.dateKey}, ${day.entryCount} ${day.entryCount === 1 ? "entry" : "entries"}`
            : `${cell.dateKey}. ${emptyHint}`;

          if (day && onSelectDay) {
            return (
              <button
                aria-label={label}
                className={cellClasses}
                key={cell.dateKey}
                onClick={() => onSelectDay(day)}
                type="button"
              >
                {cell.dayNumber}
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: moodStyles[day.mood].orb }}
                />
              </button>
            );
          }

          if (day?.href) {
            return (
              <Link
                aria-label={label}
                className={cellClasses}
                href={day.href}
                key={cell.dateKey}
              >
                {cell.dayNumber}
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: moodStyles[day.mood].orb }}
                />
              </Link>
            );
          }

          return (
            <span
              aria-label={label}
              className={cellClasses}
              key={cell.dateKey}
              role="img"
            >
              {cell.dayNumber}
            </span>
          );
        })}
      </div>

      <p className="mt-5 flex items-center gap-2 text-xs text-muted">
        <NotebookPen aria-hidden="true" size={14} />
        Highlighted days have a diary page. Tap one to read it.
      </p>
    </section>
  );
}
