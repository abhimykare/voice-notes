"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  BookHeart,
  CalendarDays,
  Home,
  Mic,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Memory as DomainMemory } from "@/domain/memory";
import { BrandMark } from "@/features/dashboard/components/brand-mark";
import { DashboardHome } from "@/features/dashboard/components/dashboard-home";
import {
  MemoryTimeline,
  readOfflineMemoryCache,
  sampleMemories,
  setActiveOfflineScope,
  writeOfflineMemoryCache,
} from "@/features/memories";
import {
  describeWeeklyInsight,
  summarizeRecentWeek,
} from "@/features/memories/insights";
import { SettingsPanel } from "@/features/settings";
import {
  OfflineQueueSync,
  readOfflineVoiceQueue,
  VoiceCapture,
} from "@/features/voice";
import type { QueuedVoiceDraft } from "@/features/voice";
import type { MemoryEntry } from "@/features/memories/types";
import { focusFirstControl, keepFocusInside } from "@/lib/focus";

export type ExperienceView = "home" | "memories" | "settings";

interface MemoraVoiceExperienceProps {
  demo?: boolean;
  initialView?: ExperienceView;
  userId?: string;
  userName?: string;
}

const navigation = [
  { icon: Home, id: "home", label: "Home" },
  { icon: BookHeart, id: "memories", label: "Memories" },
  { icon: Settings, id: "settings", label: "Settings" },
] as const;

/** ==> the two view tabs that sit left of the record button on phones */
const mobileLeadingNavigation = [
  { icon: Home, id: "home", label: "Home" },
  { icon: BookHeart, id: "memories", label: "Diary" },
] as const;

const subscribeToNothing = () => () => undefined;

/** ==> the visitor's local date is only known in the browser, so the server renders a neutral placeholder */
function readLocalDate() {
  return new Intl.DateTimeFormat("en", { dateStyle: "full" }).format(new Date());
}

function toDisplayMemory(memory: DomainMemory, localOnly = false): MemoryEntry {
  const recordedAt = new Intl.DateTimeFormat("en", {
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    month: "short",
  }).format(new Date(memory.recordedAt));

  return {
    diaryDate: memory.diaryDate,
    emotionTags: memory.emotionTags,
    id: memory.id,
    localOnly,
    sections: memory.sections,
    location: memory.location?.label ?? "Private location",
    mood: memory.mood,
    recordedAt,
    recordedAtISO: memory.recordedAt,
    summary: memory.summary || memory.refinedTranscript.slice(0, 180),
    tags: memory.tags.length ? memory.tags : memory.emotionTags,
    title: memory.title,
    transcript: memory.refinedTranscript || memory.rawTranscript,
  };
}

/** ==> a queued session has not been written up yet, so it shows as a plain waiting note */
function toLocalMemory(memory: QueuedVoiceDraft): MemoryEntry {
  const spokenAt = new Date(memory.recordedAt);
  const preview = memory.transcript.trim();

  return {
    id: memory.queueId,
    localOnly: true,
    location: memory.location?.label || "Private location",
    mood: "reflective",
    recordedAt: new Intl.DateTimeFormat("en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(Number.isNaN(spokenAt.getTime()) ? new Date() : spokenAt),
    recordedAtISO: memory.recordedAt,
    summary: "Waiting to be written into your diary.",
    tags: ["waiting to sync"],
    title: preview.length > 60 ? `${preview.slice(0, 57)}…` : preview,
    transcript: preview,
  };
}

async function fetchMemories() {
  const memories: MemoryEntry[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(`/api/memories?limit=50&page=${page}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return undefined;
    }

    const result = (await response.json()) as {
      data?: {
        items?: DomainMemory[];
        pagination?: { hasMore?: boolean };
      };
      meta?: { source?: string };
    };
    const items = result.data?.items ?? [];
    const localOnly = result.meta?.source === "demo";
    memories.push(...items.map((memory) => toDisplayMemory(memory, localOnly)));
    hasMore = Boolean(result.data?.pagination?.hasMore);
    page += 1;
  }

  return memories;
}

export function MemoraVoiceExperience({
  demo = false,
  initialView = "home",
  userId,
  userName = "Aanya",
}: MemoraVoiceExperienceProps) {
  const [view, setView] = useState<ExperienceView>(initialView);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [memories, setMemories] = useState<readonly MemoryEntry[]>(
    demo ? sampleMemories : [],
  );
  const [loadingMemories, setLoadingMemories] = useState(!demo);
  const voiceDialogRef = useRef<HTMLDivElement>(null);
  const queueScope = userId || "demo";
  const currentDate = useSyncExternalStore(
    subscribeToNothing,
    readLocalDate,
    () => "Today",
  );
  const weeklyInsight = summarizeRecentWeek(memories);
  const weeklyPeak = Math.max(1, ...weeklyInsight.counts);

  /** ==> sessions still waiting to be written are shown alongside saved pages so nothing looks lost */
  const withQueuedEntries = useCallback(
    (saved: readonly MemoryEntry[]) => [
      ...readOfflineVoiceQueue(queueScope).map(toLocalMemory),
      ...saved,
    ],
    [queueScope],
  );

  const refreshMemories = useCallback(async () => {
    if (demo) {
      return;
    }

    const loadedMemories = await fetchMemories();
    if (loadedMemories !== undefined) {
      setMemories(withQueuedEntries(loadedMemories));
      await writeOfflineMemoryCache(queueScope, loadedMemories);
      return;
    }

    const snapshot = await readOfflineMemoryCache(queueScope);
    if (snapshot) {
      setMemories(withQueuedEntries(snapshot.memories));
    }
  }, [demo, queueScope, withQueuedEntries]);

  useEffect(() => {
    let active = true;
    if (demo) {
      const hydrationTimer = window.setTimeout(() => {
        if (active) {
          setMemories([
            ...readOfflineVoiceQueue(queueScope).map(toLocalMemory),
            ...sampleMemories,
          ]);
          setLoadingMemories(false);
        }
      }, 0);
      return () => {
        active = false;
        window.clearTimeout(hydrationTimer);
      };
    }

    setActiveOfflineScope(queueScope);
    // ==> queued sessions render immediately; saved pages arrive with the fetch below
    const queuedTimer = window.setTimeout(() => {
      if (active) {
        setMemories(withQueuedEntries([]));
      }
    }, 0);
    void fetchMemories()
      .then(async (loadedMemories) => {
        if (loadedMemories !== undefined) {
          if (active) {
            setMemories(withQueuedEntries(loadedMemories));
          }
          await writeOfflineMemoryCache(queueScope, loadedMemories);
          return;
        }

        const snapshot = await readOfflineMemoryCache(queueScope);
        if (active && snapshot) {
          setMemories(withQueuedEntries(snapshot.memories));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) {
          setLoadingMemories(false);
        }
      });

    return () => {
      active = false;
      window.clearTimeout(queuedTimer);
    };
  }, [demo, queueScope, withQueuedEntries]);

  useEffect(() => {
    if (!voiceOpen) {
      return;
    }

    const dialog = voiceDialogRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      if (dialog) {
        focusFirstControl(dialog);
      }
    }, 0);
    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setVoiceOpen(false);
      } else if (dialog) {
        keepFocusInside(event, dialog);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleDialogKeys);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleDialogKeys);
      previouslyFocused?.focus();
    };
  }, [voiceOpen]);

  const selectView = (nextView: ExperienceView) => {
    setView(nextView);
  };

  return (
    <div className="app-canvas min-h-dvh bg-background text-foreground">
      <a
        className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-contrast transition-transform focus:translate-y-0"
        href="#memoravoice-main"
      >
        Skip to content
      </a>

      <header className="glass-surface safe-area-top sticky top-0 z-40 flex min-h-[4.5rem] items-center justify-between border-b border-border/70 px-5 lg:hidden">
        <BrandMark />
        <div className="flex items-center gap-2">
          {!demo ? (
            <Link
              aria-label="Open diary calendar"
              className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-muted transition hover:border-accent/30 hover:text-foreground"
              href="/app/calendar"
            >
              <CalendarDays size={18} />
            </Link>
          ) : null}
          <button
            aria-label="Search memories"
            className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-muted transition hover:border-accent/30 hover:text-foreground"
            onClick={() => selectView("memories")}
            type="button"
          >
            <Search size={18} />
          </button>
          <span
            aria-label={`${userName} profile`}
            className="grid size-11 place-items-center rounded-xl bg-accent text-xs font-bold text-accent-contrast"
            role="img"
          >
            {userName.slice(0, 1).toUpperCase()}
          </span>
        </div>
      </header>

      <div className="mx-auto flex min-h-dvh w-full max-w-[1760px]">
        <aside className="glass-surface fixed inset-y-0 left-0 z-30 hidden w-[17rem] flex-col border-r border-border px-5 py-6 lg:flex xl:w-72 xl:px-6">
          <BrandMark />
          <p className="mt-11 px-3 text-[0.625rem] font-bold tracking-[0.15em] text-muted uppercase">
            Your space
          </p>
          <nav aria-label="Primary navigation" className="mt-3 space-y-1.5">
            {navigation.map(({ icon: Icon, id, label }) => (
              <button
                aria-current={view === id ? "page" : undefined}
                className={`group relative flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${view === id ? "bg-accent-soft text-foreground" : "text-muted hover:bg-surface-muted/65 hover:text-foreground"}`}
                key={id}
                onClick={() => selectView(id)}
                type="button"
              >
                <span className={`grid size-8 place-items-center rounded-lg transition ${view === id ? "bg-accent text-accent-contrast shadow-sm" : "bg-surface-muted text-muted group-hover:text-foreground"}`}>
                  <Icon size={16} />
                </span>
                {label}
                {view === id ? <span className="absolute right-3 size-1.5 rounded-full bg-accent" /> : null}
              </button>
            ))}
            {!demo ? (
              <Link
                className="group relative flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-muted transition hover:bg-surface-muted/65 hover:text-foreground"
                href="/app/calendar"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-surface-muted text-muted transition group-hover:text-foreground">
                  <CalendarDays size={16} />
                </span>
                Calendar
              </Link>
            ) : null}
          </nav>
          <button
            className="mt-6 flex min-h-13 items-center justify-center gap-2.5 rounded-xl bg-accent px-4 text-sm font-bold text-accent-contrast transition hover:bg-accent-strong"
            onClick={() => setVoiceOpen(true)}
            type="button"
          >
            <span className="grid size-7 place-items-center rounded-lg bg-white/13">
              <Mic size={15} />
            </span>
            New voice memory
          </button>

          <div className="mt-auto overflow-hidden rounded-2xl border border-border bg-surface/70 p-4">
            <div className="flex items-center justify-between">
              <span className="icon-shell size-9 rounded-xl">
                <Sparkles size={16} />
              </span>
              <span className="text-[0.6rem] font-bold tracking-[0.12em] text-muted uppercase">Insight</span>
            </div>
            <p className="mt-4 text-sm font-semibold">Your week in feelings</p>
            <p className="mt-1.5 text-xs leading-5 text-muted">
              {describeWeeklyInsight(weeklyInsight)}
            </p>
            <div
              aria-label={`Memories per day for the last seven days: ${weeklyInsight.counts.join(", ")}`}
              className="mt-4 flex h-8 items-end gap-1"
              role="img"
            >
              {weeklyInsight.counts.map((count, index) => (
                <span
                  className="flex-1 rounded-sm bg-gradient-to-t from-accent/45 to-accent-secondary/60"
                  key={weeklyInsight.labels[index] + index}
                  style={{
                    height: `${Math.max(count > 0 ? 25 : 8, Math.round((count / weeklyPeak) * 100))}%`,
                    opacity: count > 0 ? 1 : 0.35,
                  }}
                />
              ))}
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t border-border/60 pt-5">
            <span className="grid size-10 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-contrast">
              {userName.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{userName}</p>
              <p className="truncate text-xs text-muted">Your private journal</p>
            </div>
          </div>
        </aside>

        <main
          className="min-w-0 flex-1 px-5 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-8 lg:ml-[17rem] lg:px-10 lg:pt-7 lg:pb-12 xl:ml-72 xl:px-12"
          id="memoravoice-main"
          tabIndex={-1}
        >
          <div className="mx-auto mb-7 hidden max-w-6xl items-center justify-between lg:flex">
            <div>
              <p className="text-xs font-medium text-muted">{currentDate}</p>
              <p className="mt-0.5 text-sm font-semibold">A quiet place to remember</p>
            </div>
            <div className="flex items-center gap-2">
              {!demo ? (
                <Link
                  aria-label="Open diary calendar"
                  className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-muted shadow-sm transition hover:border-accent/30 hover:text-foreground"
                  href="/app/calendar"
                >
                  <CalendarDays size={18} />
                </Link>
              ) : null}
              <button
                aria-label="Search memories"
                className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-muted shadow-sm transition hover:border-accent/30 hover:text-foreground"
                onClick={() => selectView("memories")}
                type="button"
              >
                <Search size={18} />
              </button>
              <span
                aria-label={`${userName} profile`}
                className="grid size-11 place-items-center rounded-xl bg-accent text-sm font-bold text-accent-contrast"
                role="img"
              >
                {userName.slice(0, 1).toUpperCase()}
              </span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              initial={{ opacity: 0, y: 10 }}
              key={view}
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              {view === "home" ? (
                <DashboardHome
                  loading={loadingMemories}
                  memories={memories}
                  onExplore={() => selectView("memories")}
                  onRecord={() => setVoiceOpen(true)}
                  userName={userName}
                />
              ) : null}
              {view === "memories" ? (
                <MemoryTimeline loading={loadingMemories} memories={memories} />
              ) : null}
              {view === "settings" ? (
                <SettingsPanel
                  demo={demo}
                  memories={memories}
                  queueScope={queueScope}
                  userName={userName}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav
        aria-label="Mobile primary navigation"
        style={{ gridTemplateColumns: `repeat(${demo ? 4 : 5}, minmax(0, 1fr))` }}
        className="fixed right-[max(0.75rem,env(safe-area-inset-right))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-40 mx-auto grid h-16 max-w-[34rem] items-stretch gap-0.5 overflow-hidden rounded-2xl border border-border bg-surface/95 p-1.5 shadow-float backdrop-blur-xl lg:hidden"
      >
        {mobileLeadingNavigation.map(({ icon: Icon, id, label }) => (
          <button
            aria-current={view === id ? "page" : undefined}
            className={`flex h-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[0.625rem] leading-none font-bold transition ${view === id ? "bg-accent-soft text-accent" : "text-muted active:bg-surface-muted"}`}
            key={id}
            onClick={() => selectView(id)}
            type="button"
          >
            <Icon size={19} />
            <span className="max-w-full truncate">{label}</span>
          </button>
        ))}

        <motion.button
          aria-label="Record a new diary entry"
          className="flex h-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-accent text-[0.625rem] leading-none font-bold text-accent-contrast"
          onClick={() => setVoiceOpen(true)}
          type="button"
          whileTap={{ scale: 0.94 }}
        >
          <Mic size={19} />
          <span className="max-w-full truncate">Record</span>
        </motion.button>

        {demo ? null : (
          <Link
            className="flex h-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[0.625rem] leading-none font-bold text-muted transition active:bg-surface-muted"
            href="/app/calendar"
          >
            <CalendarDays size={19} />
            <span className="max-w-full truncate">Calendar</span>
          </Link>
        )}

        <button
          aria-current={view === "settings" ? "page" : undefined}
          className={`flex h-full min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[0.625rem] leading-none font-bold transition ${view === "settings" ? "bg-accent-soft text-accent" : "text-muted active:bg-surface-muted"}`}
          onClick={() => selectView("settings")}
          type="button"
        >
          <Settings size={19} />
          <span className="max-w-full truncate">Settings</span>
        </button>
      </nav>

      <AnimatePresence>
        {voiceOpen ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[80] overflow-y-auto bg-foreground/45 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:grid sm:place-items-center sm:p-5"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
          >
            <motion.div
              animate={{ opacity: 1, scale: 1, y: 0 }}
              aria-label="Record a diary entry"
              aria-modal="true"
              className="mx-auto w-full max-w-3xl"
              exit={{ opacity: 0, scale: 0.98, y: 12 }}
              initial={{ opacity: 0, scale: 0.98, y: 18 }}
              role="dialog"
              ref={voiceDialogRef}
              tabIndex={-1}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            >
              <VoiceCapture
                demo={demo}
                onClose={() => setVoiceOpen(false)}
                onSaved={(outcome) => {
                  setVoiceOpen(false);
                  selectView("memories");
                  if (demo) {
                    setMemories([
                      ...readOfflineVoiceQueue(queueScope).map(toLocalMemory),
                      ...sampleMemories,
                    ]);
                  } else if (outcome === "stored") {
                    void refreshMemories();
                  }
                }}
                queueScope={queueScope}
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {!demo ? (
        <OfflineQueueSync onSynced={refreshMemories} queueScope={queueScope} />
      ) : null}
    </div>
  );
}
