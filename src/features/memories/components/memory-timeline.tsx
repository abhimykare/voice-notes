"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, LayoutList, Search, SlidersHorizontal } from "lucide-react";
import { motion } from "motion/react";
import { MemoryCard } from "@/features/memories/components/memory-card";
import { moodStyles } from "@/features/memories/data";
import type { MemoryEntry, MemoryMood } from "@/features/memories/types";

interface MemoryTimelineProps {
  memories: readonly MemoryEntry[];
}

type TimelineView = "list" | "calendar";

const moodFilters: readonly (MemoryMood | "all")[] = [
  "all",
  "calm",
  "joyful",
  "grateful",
  "hopeful",
  "reflective",
  "nostalgic",
  "sad",
  "anxious",
  "angry",
  "neutral",
];

function dayKey(value: Date) {
  return `${value.getFullYear()}-${value.getMonth()}-${value.getDate()}`;
}

export function MemoryTimeline({ memories }: MemoryTimelineProps) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState<MemoryMood | "all">("all");
  const [view, setView] = useState<TimelineView>("list");

  const visibleMemories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return memories.filter((memory) => {
      const searchable = [
        memory.title,
        memory.summary,
        memory.location,
        ...memory.tags,
      ]
        .join(" ")
        .toLowerCase();

      return (
        (mood === "all" || memory.mood === mood) &&
        searchable.includes(normalizedQuery)
      );
    });
  }, [memories, mood, query]);

  const calendar = useMemo(() => {
    const datedMemories = visibleMemories
      .map((memory) => ({
        date: memory.recordedAtISO ? new Date(memory.recordedAtISO) : undefined,
        memory,
      }))
      .filter(
        (item): item is { date: Date; memory: MemoryEntry } =>
          Boolean(item.date && !Number.isNaN(item.date.getTime())),
      );
    const anchor = datedMemories[0]?.date ?? new Date();
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
    const memoriesByDay = new Map<number, MemoryEntry[]>();

    for (const item of datedMemories) {
      if (item.date.getFullYear() !== year || item.date.getMonth() !== month) {
        continue;
      }

      const day = item.date.getDate();
      memoriesByDay.set(day, [...(memoriesByDay.get(day) ?? []), item.memory]);
    }

    return {
      cellCount,
      daysInMonth,
      firstWeekday,
      label: new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(
        anchor,
      ),
      memoriesByDay,
    };
  }, [visibleMemories]);

  const openLocalMemory = (memory: MemoryEntry) => {
    setQuery(memory.title);
    setView("list");
  };

  return (
    <section aria-labelledby="timeline-title" className="mx-auto w-full max-w-6xl">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-accent uppercase">
            Your story, in moments
          </p>
          <h1
            className="display-heading mt-2 text-3xl font-semibold text-foreground sm:text-4xl"
            id="timeline-title"
          >
            Memory timeline
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted sm:text-base">
            Revisit the voices, places, and feelings that shaped your days.
          </p>
        </div>
        <div className="inline-flex w-fit rounded-xl border border-border bg-surface p-1 shadow-sm">
          <button
            aria-label="Show list view"
            aria-pressed={view === "list"}
            className={`grid size-11 place-items-center rounded-lg transition ${view === "list" ? "bg-foreground text-background" : "text-muted hover:bg-surface-muted hover:text-foreground"}`}
            onClick={() => setView("list")}
            type="button"
          >
            <LayoutList size={18} />
          </button>
          <button
            aria-label="Show calendar view"
            aria-pressed={view === "calendar"}
            className={`grid size-11 place-items-center rounded-lg transition ${view === "calendar" ? "bg-foreground text-background" : "text-muted hover:bg-surface-muted hover:text-foreground"}`}
            onClick={() => setView("calendar")}
            type="button"
          >
            <CalendarDays size={18} />
          </button>
        </div>
      </div>

      <div className="premium-surface mt-7 rounded-2xl p-3 sm:flex sm:items-center sm:gap-3 sm:p-3.5">
        <label className="flex min-h-12 flex-1 items-center gap-3 rounded-xl border border-transparent bg-surface-muted/60 px-4 transition focus-within:border-accent/35 focus-within:bg-surface-raised">
          <Search className="shrink-0 text-muted" size={18} />
          <span className="sr-only">Search memories</span>
          <input
            className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search a feeling, place, or moment"
            type="search"
            value={query}
          />
        </label>
        <div className="hide-scrollbar mt-3 flex items-center gap-2 overflow-x-auto pb-1 sm:mt-0 sm:max-w-[48%] sm:pb-0">
          <SlidersHorizontal className="ml-1 shrink-0 text-muted" size={17} />
          {moodFilters.map((filter) => (
            <button
              aria-pressed={mood === filter}
              className={`h-11 shrink-0 rounded-xl px-3.5 text-xs font-semibold capitalize transition ${mood === filter ? "bg-accent text-accent-contrast shadow-sm" : "border border-border bg-surface/50 text-muted-strong hover:border-accent/40"}`}
              key={filter}
              onClick={() => setMood(filter)}
              type="button"
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-xs font-semibold text-muted">
          {visibleMemories.length} {visibleMemories.length === 1 ? "memory" : "memories"}
        </p>
        {query || mood !== "all" ? (
          <button
            className="min-h-11 rounded-lg px-3 text-xs font-semibold text-accent hover:bg-accent-soft"
            onClick={() => {
              setQuery("");
              setMood("all");
            }}
            type="button"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {view === "list" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {visibleMemories.map((memory) => (
            <MemoryCard headingLevel="h2" key={memory.id} memory={memory} />
          ))}
        </div>
      ) : (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="premium-surface mt-4 rounded-2xl p-5 sm:p-7"
          initial={{ opacity: 0, y: 10 }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-[-0.03em]">{calendar.label}</h2>
            <span className="rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent">
              {visibleMemories.length} moments
            </span>
          </div>
          <div className="mt-6 grid grid-cols-7 gap-1 text-center text-xs text-muted sm:gap-2">
            {[
              "Sunday",
              "Monday",
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
            ].map((day) => (
              <span aria-label={day} className="py-2 font-bold" key={day}>
                {day.slice(0, 1)}
              </span>
            ))}
            {Array.from({ length: calendar.cellCount }, (_, index) => {
              const day = index - calendar.firstWeekday + 1;
              const dayMemories = calendar.memoriesByDay.get(day) ?? [];
              const firstMemory = dayMemories[0];
              const inMonth = day > 0 && day <= calendar.daysInMonth;
              const dayContent = (
                <>
                  {inMonth ? day : "·"}
                  {firstMemory ? (
                    <span
                      className="absolute bottom-1 size-1.5 rounded-full sm:bottom-2"
                      style={{ backgroundColor: moodStyles[firstMemory.mood].orb }}
                    />
                  ) : null}
                </>
              );

              if (firstMemory?.localOnly) {
                return (
                  <button
                    aria-label={`Show ${firstMemory.title}${dayMemories.length > 1 ? ` and ${dayMemories.length - 1} more` : ""}`}
                    className="relative grid aspect-square place-items-center rounded-lg bg-surface-muted/45 text-foreground transition hover:bg-accent-soft sm:rounded-xl"
                    key={dayKey(new Date(2026, 0, index + 1))}
                    onClick={() => openLocalMemory(firstMemory)}
                    type="button"
                  >
                    {dayContent}
                  </button>
                );
              }

              if (firstMemory) {
                const basePath = pathname.startsWith("/app") ? "/app" : "/demo";
                return (
                  <Link
                    aria-label={`Open ${firstMemory.title}${dayMemories.length > 1 ? ` and ${dayMemories.length - 1} more` : ""}`}
                    className="relative grid aspect-square place-items-center rounded-lg bg-surface-muted/45 text-foreground transition hover:bg-accent-soft sm:rounded-xl"
                    href={`${basePath}/memories/${firstMemory.id}`}
                    key={dayKey(new Date(2026, 0, index + 1))}
                  >
                    {dayContent}
                  </Link>
                );
              }

              return (
                <span
                  aria-hidden={!inMonth}
                  className={`relative grid aspect-square place-items-center rounded-lg sm:rounded-xl ${inMonth ? "bg-surface-muted/45 text-foreground" : "text-transparent"}`}
                  key={dayKey(new Date(2026, 0, index + 1))}
                >
                  {dayContent}
                </span>
              );
            })}
          </div>
        </motion.div>
      )}

      {visibleMemories.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface/70 px-6 py-16 text-center">
          <p className="text-lg font-semibold">No moments match that search.</p>
          <p className="mt-2 text-sm text-muted">Try another feeling or clear the filters.</p>
          <button
            className="mt-5 rounded-xl bg-foreground px-5 py-3 text-sm font-semibold text-background"
            onClick={() => {
              setQuery("");
              setMood("all");
            }}
            type="button"
          >
            Show every memory
          </button>
        </div>
      ) : null}
    </section>
  );
}
