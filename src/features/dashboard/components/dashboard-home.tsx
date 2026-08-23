"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  CalendarHeart,
  Flame,
  Heart,
  Mic,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { motion } from "motion/react";
import { Skeleton } from "@/components/ui/loader";
import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { MemoryCard } from "@/features/memories";
import { computeDayStreak } from "@/features/memories/insights";
import type { MemoryEntry } from "@/features/memories/types";

interface DashboardHomeProps {
  /** ==> true while saved pages are still being fetched, so counts are not shown as zero */
  loading?: boolean;
  memories: readonly MemoryEntry[];
  onExplore: () => void;
  onRecord: () => void;
  userName?: string;
}

const subscribeToClock = () => () => undefined;

function getGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardHome({
  loading = false,
  memories,
  onExplore,
  onRecord,
  userName = "Aanya",
}: DashboardHomeProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const greeting = useSyncExternalStore(subscribeToClock, getGreeting, () => "Welcome back");
  const featuredMemory = memories[0];
  const dayStreak = computeDayStreak(memories);
  const stats = [
    {
      accent: "text-[#c9634e]",
      icon: Flame,
      label: "Day streak",
      surface: "bg-[#fbe8df] dark:bg-[#4a2c27]",
      value: String(dayStreak),
    },
    {
      accent: "text-accent",
      icon: CalendarHeart,
      label: "Memories",
      surface: "bg-accent-soft",
      value: String(memories.length),
    },
    {
      accent: "text-accent-secondary",
      icon: TrendingUp,
      label: "Mood range",
      surface: "bg-accent-secondary/10",
      value: String(new Set(memories.map((memory) => memory.mood)).size),
    },
  ] as const;

  const toggleFeaturedPlayback = () => {
    if (!featuredMemory || !("speechSynthesis" in window)) {
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(featuredMemory.transcript);
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  useEffect(() => {
    return () => window.speechSynthesis?.cancel();
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface shadow-card lg:grid lg:min-h-[390px] lg:grid-cols-[1fr_0.82fr]">
        <div className="relative z-10 p-5 sm:p-8 lg:flex lg:flex-col lg:justify-center lg:p-10">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-accent-soft px-3 py-2 text-xs font-bold text-accent">
            <Sparkles size={14} />
            Your private voice journal
          </span>
          <h1 className="display-heading mt-5 text-[2.55rem] leading-[1] font-semibold sm:text-5xl lg:text-[3.45rem]">
            {greeting},<br />{userName}.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
            What felt important, surprising, or simply worth keeping today?
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <motion.button
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
              onClick={onRecord}
              type="button"
              whileTap={{ scale: 0.97 }}
            >
              <Mic size={18} />
              Capture a memory
            </motion.button>
            <button
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-surface-raised px-5 text-sm font-semibold text-muted-strong transition hover:border-accent/35 hover:text-foreground"
              onClick={onExplore}
              type="button"
            >
              Explore your story
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
        <div className="relative min-h-[235px] overflow-hidden border-t border-[#e8dacd] bg-[#fbf1e2] lg:min-h-full lg:border-t-0 lg:border-l">
          <MemoryIllustration className="absolute inset-0 h-full w-full object-cover object-[62%_center] lg:object-[68%_center]" />
          <div className="absolute right-4 bottom-4 rounded-xl bg-white/90 px-3 py-2 text-xs font-bold text-[#4d4750] shadow-sm">
            {loading
              ? "Opening your diary…"
              : `${memories.length} ${memories.length === 1 ? "day" : "days"} written`}
          </div>
        </div>
      </section>

      <section aria-label="Memory overview" className="premium-surface mt-4 grid grid-cols-3 divide-x divide-border overflow-hidden rounded-2xl">
        {stats.map(({ accent, icon: Icon, label, surface, value }, index) => (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="min-w-0 p-3.5 sm:flex sm:items-center sm:gap-4 sm:p-5"
            initial={{ opacity: 0, y: 8 }}
            key={label}
            transition={{ delay: index * 0.06 }}
          >
            <span className={`grid size-9 place-items-center rounded-xl sm:size-11 ${surface} ${accent}`}>
              <Icon size={19} />
            </span>
            <div className="mt-3 sm:mt-0">
              {loading ? (
                <Skeleton className="h-6 w-10 sm:h-8" />
              ) : (
                <p className="display-heading text-lg font-semibold text-foreground sm:text-2xl">{value}</p>
              )}
              <p className="mt-0.5 truncate text-[0.62rem] font-semibold text-muted sm:text-xs">{label}</p>
            </div>
          </motion.div>
        ))}
      </section>

      <section className="mt-9 sm:mt-11">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[0.68rem] font-bold tracking-[0.15em] text-accent uppercase">Return to a feeling</p>
            <h2 className="display-heading mt-2 text-2xl font-semibold text-foreground sm:text-3xl">
              Recent days
            </h2>
          </div>
          <button
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-accent transition hover:bg-accent-soft"
            onClick={onExplore}
            type="button"
          >
            View all
            <ArrowRight size={16} />
          </button>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {loading
            ? Array.from({ length: 2 }, (_, index) => (
                <Skeleton className="h-48 rounded-2xl" key={index} />
              ))
            : memories
                .slice(0, 2)
                .map((memory) => (
                  <MemoryCard compact key={memory.id} memory={memory} />
                ))}
        </div>
      </section>

      {featuredMemory ? (
        <section className="mt-10 overflow-hidden rounded-2xl border border-border bg-note-violet px-5 py-6 shadow-card sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-7">
          <div className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface/70 text-accent">
              <Heart size={21} />
            </span>
            <div>
              <p className="text-[0.64rem] font-bold tracking-[0.13em] text-muted-strong uppercase">A memory to revisit</p>
              <h2 className="display-heading mt-2 text-xl font-semibold">{featuredMemory.title}</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-strong">{featuredMemory.summary}</p>
            </div>
          </div>
          <button
            aria-label={isSpeaking ? "Stop narrated playback" : "Narrate this memory"}
            className="mt-5 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-foreground px-4 text-sm font-semibold text-background sm:mt-0"
            onClick={toggleFeaturedPlayback}
            type="button"
          >
            {isSpeaking ? <Pause fill="currentColor" size={15} /> : <Play fill="currentColor" size={15} />}
            {isSpeaking ? "Stop narration" : "Hear narration"}
          </button>
        </section>
      ) : null}
    </div>
  );
}
