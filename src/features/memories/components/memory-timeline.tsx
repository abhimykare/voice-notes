"use client";

import { useMemo, useState } from "react";
import { CalendarDays, LayoutList, Search, SlidersHorizontal } from "lucide-react";
import { motion } from "motion/react";
import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { Skeleton } from "@/components/ui/loader";
import { DiaryCalendar } from "@/features/memories/components/diary-calendar";
import { MemoryCard } from "@/features/memories/components/memory-card";
import type { MemoryEntry, MemoryMood } from "@/features/memories/types";

interface MemoryTimelineProps {
  /** ==> true while saved pages are still loading, so an empty diary is not implied too early */
  loading?: boolean;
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

export function MemoryTimeline({
  loading = false,
  memories,
}: MemoryTimelineProps) {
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

  /** ==> one calendar cell per written day, keyed by the local date the words were spoken */
  const calendarDays = useMemo(
    () =>
      visibleMemories
        .map((memory) => {
          const recorded = memory.recordedAtISO
            ? new Date(memory.recordedAtISO)
            : undefined;
          const diaryDate =
            memory.diaryDate ??
            (recorded && !Number.isNaN(recorded.getTime())
              ? `${recorded.getFullYear()}-${String(recorded.getMonth() + 1).padStart(2, "0")}-${String(recorded.getDate()).padStart(2, "0")}`
              : undefined);

          return diaryDate
            ? {
                diaryDate,
                entryCount: memory.sections?.length ?? 1,
                mood: memory.mood,
                title: memory.title,
              }
            : undefined;
        })
        .filter((day): day is NonNullable<typeof day> => day !== undefined),
    [visibleMemories],
  );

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
          {visibleMemories.length} {visibleMemories.length === 1 ? "day" : "days"}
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

      {loading ? (
        <div aria-busy="true" className="mt-4 grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="h-56 rounded-2xl" key={index} />
          ))}
          <span className="sr-only">Opening your diary</span>
        </div>
      ) : view === "list" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {visibleMemories.map((memory) => (
            <MemoryCard headingLevel="h2" key={memory.id} memory={memory} />
          ))}
        </div>
      ) : (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="mt-4"
          initial={{ opacity: 0, y: 10 }}
        >
          <DiaryCalendar
            days={calendarDays}
            emptyHint="Nothing written on this day."
            onSelectDay={(day) => {
              const match = visibleMemories.find(
                (memory) => memory.id === day.diaryDate || memory.diaryDate === day.diaryDate,
              );
              if (match) {
                setQuery(match.title);
                setView("list");
              }
            }}
          />
        </motion.div>
      )}

      {!loading && visibleMemories.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-surface/70 px-6 py-12 text-center">
          {memories.length === 0 ? (
            <MemoryIllustration
              className="mx-auto mb-6 h-40 w-auto max-w-full rounded-2xl object-contain"
              variant="voiceApp"
            />
          ) : null}
          <p className="text-lg font-semibold">
            {memories.length === 0
              ? "Your diary is waiting for its first entry."
              : "No days match that search."}
          </p>
          <p className="mt-2 text-sm text-muted">
            {memories.length === 0
              ? "Tap Record and say how your day is going."
              : "Try another feeling or clear the filters."}
          </p>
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
