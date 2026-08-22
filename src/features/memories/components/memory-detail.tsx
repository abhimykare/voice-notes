"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Headphones,
  LoaderCircle,
  MapPin,
  Pause,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  WandSparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { Button } from "@/components/ui/button";
import { moodStyles } from "@/features/memories/data";
import type { MemoryEntry } from "@/features/memories/types";
import { useThemeStore } from "@/features/settings/store/theme-store";
import { focusFirstControl, keepFocusInside } from "@/lib/focus";

interface MemoryDetailProps {
  backHref: string;
  memory: MemoryEntry;
  mutable?: boolean;
}

interface Reflection {
  gentleQuestion: string;
  headline: string;
  insight: string;
  themes: string[];
}

const reflectionOptions = [
  { label: "What mattered?", prompt: "What mattered most in this memory?" },
  { label: "What changed?", prompt: "What changed for me in this memory?" },
  { label: "Carry forward", prompt: "What could I carry forward from this memory?" },
] as const;

async function readErrorMessage(response: Response) {
  try {
    const payload = (await response.json()) as {
      error?: { message?: string };
    };
    return payload.error?.message || "The request could not be completed.";
  } catch {
    return "The request could not be completed.";
  }
}

export function MemoryDetail({ backHref, memory, mutable = false }: MemoryDetailProps) {
  const router = useRouter();
  const reflectionTone = useThemeStore((state) => state.reflectionTone);
  const [draft, setDraft] = useState(memory);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isReflectionSpeaking, setIsReflectionSpeaking] = useState(false);
  const [reflecting, setReflecting] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [reflection, setReflection] = useState<Reflection>();
  const [reflectionFocus, setReflectionFocus] = useState<string>();
  const [message, setMessage] = useState<string>();
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const mood = moodStyles[draft.mood];

  const togglePlayback = () => {
    if (!("speechSynthesis" in window)) {
      setMessage("Voice playback is not supported by this browser.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    if (isReflectionSpeaking) {
      window.speechSynthesis.cancel();
      setIsReflectionSpeaking(false);
    }

    const utterance = new SpeechSynthesisUtterance(draft.transcript);
    utterance.rate = 0.96;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const toggleReflectionPlayback = () => {
    if (!reflection || !("speechSynthesis" in window)) {
      setMessage("Voice playback is not supported by this browser.");
      return;
    }

    if (isReflectionSpeaking) {
      window.speechSynthesis.cancel();
      setIsReflectionSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    const utterance = new SpeechSynthesisUtterance(
      `${reflection.headline}. ${reflection.insight} ${reflection.gentleQuestion}`,
    );
    utterance.rate = 0.94;
    utterance.onend = () => setIsReflectionSpeaking(false);
    utterance.onerror = () => setIsReflectionSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsReflectionSpeaking(true);
  };

  const saveChanges = async () => {
    if (!mutable) {
      setEditing(false);
      setMessage("Demo edits stay in this preview and are not uploaded.");
      return;
    }

    setSaving(true);
    setMessage(undefined);

    try {
      const response = await fetch(`/api/memories/${memory.id}`, {
        body: JSON.stringify({
          refinedTranscript: draft.transcript,
          summary: draft.summary,
          title: draft.title,
        }),
        headers: { "Content-Type": "application/json" },
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      setEditing(false);
      setMessage("Memory updated.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The memory could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  const deleteMemory = async () => {
    if (!mutable) {
      setConfirmDelete(false);
      setMessage("Sample memories are read-only and cannot be deleted.");
      return;
    }

    setDeleting(true);
    setMessage(undefined);

    try {
      const response = await fetch(`/api/memories/${memory.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      router.push(backHref);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The memory could not be deleted.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const suggestEdits = async () => {
    if (!draft.transcript.trim()) {
      setMessage("Add a transcript before asking AI for suggestions.");
      return;
    }

    setEnhancing(true);
    setMessage(undefined);

    if (!mutable) {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      const opening = draft.transcript.split(/[.!?]/)[0]?.trim();
      setDraft((current) => ({
        ...current,
        title: opening?.split(" ").slice(0, 8).join(" ") || current.title,
      }));
      setMessage("A sample title suggestion was added. Demo edits stay on this device.");
      setEnhancing(false);
      return;
    }

    try {
      const response = await fetch("/api/ai/process", {
        body: JSON.stringify({
          language: "en-US",
          tone: reflectionTone,
          transcript: draft.transcript,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      const payload = (await response.json()) as {
        data?: { summary?: string; title?: string };
      };
      if (!payload.data?.title || !payload.data.summary) {
        throw new Error("AI did not return a complete suggestion. Please try again.");
      }

      setDraft((current) => ({
        ...current,
        summary: payload.data!.summary!,
        title: payload.data!.title!,
      }));
      setMessage("AI suggested a title and summary. Review them before saving.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "AI suggestions are unavailable right now. Your edits were kept.",
      );
    } finally {
      setEnhancing(false);
    }
  };

  const reflect = async (prompt: string) => {
    setReflecting(true);
    setReflectionFocus(prompt);
    setMessage(undefined);

    if (!mutable) {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      setReflection({
        gentleQuestion: `What part of this ${draft.mood} moment would you like to carry into tomorrow?`,
        headline: "A feeling worth noticing",
        insight: `This memory holds a ${draft.mood} thread around ${draft.tags.slice(0, 2).join(" and ") || "an ordinary moment"}. Returning to its concrete details can help preserve what made it meaningful.`,
        themes: [...draft.tags.slice(0, 4)],
      });
      setReflecting(false);
      return;
    }

    try {
      const response = await fetch("/api/ai/reflect", {
        body: JSON.stringify(
          mutable
            ? { memoryId: memory.id, prompt }
            : {
                memory: {
                  emotionTags: [...(draft.emotionTags ?? draft.tags)],
                  mood: draft.mood,
                  refinedTranscript: draft.transcript,
                  summary: draft.summary,
                  title: draft.title,
                },
                prompt,
              },
        ),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(await readErrorMessage(response));
      }

      const payload = (await response.json()) as { data: Reflection };
      setReflection(payload.data);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Reflection is unavailable. Check the Gemini and sign-in configuration.",
      );
    } finally {
      setReflecting(false);
    }
  };

  const shareMemory = async () => {
    const shareText = `${draft.title}\n\n${draft.summary}`;

    try {
      if (navigator.share) {
        await navigator.share({ text: shareText, title: draft.title });
      } else {
        await navigator.clipboard.writeText(shareText);
        setMessage("A private summary was copied to your clipboard.");
      }
    } catch {
      setMessage("Sharing was cancelled.");
    }
  };

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );

  useEffect(() => {
    if (!confirmDelete) {
      return;
    }

    const dialog = deleteDialogRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => {
      if (dialog) {
        focusFirstControl(dialog);
      }
    }, 0);
    const handleDialogKeys = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDelete(false);
      } else if (dialog) {
        keepFocusInside(event, dialog);
      }
    };

    window.addEventListener("keydown", handleDialogKeys);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleDialogKeys);
      previouslyFocused?.focus();
    };
  }, [confirmDelete]);

  return (
    <main className="app-canvas min-h-dvh px-4 py-5 text-foreground sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex items-center justify-between gap-3">
          <Button asChild size="sm" variant="ghost">
            <Link href={backHref}>
              <ArrowLeft size={16} />
              Back to memories
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Button
              aria-label="Share memory"
              onClick={() => void shareMemory()}
              size="icon"
              variant="secondary"
            >
              <Share2 size={17} />
            </Button>
            <Button
              aria-label={editing ? "Stop editing" : "Edit memory"}
              onClick={() => setEditing((value) => !value)}
              size="icon"
              variant="secondary"
            >
              {editing ? <X size={17} /> : <Pencil size={17} />}
            </Button>
          </div>
        </div>

        <article className="mt-5 flex flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-float sm:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="order-1 p-5 sm:p-8 lg:p-11">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${mood.className}`}>
                {mood.label}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-strong">
                <MapPin size={13} />
                {draft.location}
              </span>
              <span className="text-xs font-medium text-muted">{draft.recordedAt}</span>
            </div>

            {editing ? (
              <div className="mt-7 space-y-5">
                <label className="block">
                  <span className="text-xs font-semibold text-muted-strong">Title</span>
                  <input
                    className="mt-2 w-full rounded-2xl border border-border bg-surface-raised px-4 py-3 text-xl font-semibold outline-none focus:border-accent"
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    value={draft.title}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-muted-strong">Summary</span>
                  <textarea
                    className="mt-2 min-h-28 w-full resize-y rounded-2xl border border-border bg-surface-raised px-4 py-3 text-sm leading-7 outline-none focus:border-accent"
                    onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
                    value={draft.summary}
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-muted-strong">Transcript</span>
                  <textarea
                    className="mt-2 min-h-52 w-full resize-y rounded-2xl border border-border bg-surface-raised px-4 py-3 text-sm leading-7 outline-none focus:border-accent"
                    onChange={(event) => setDraft({ ...draft, transcript: event.target.value })}
                    value={draft.transcript}
                  />
                </label>
                <div className="rounded-2xl border border-accent/20 bg-accent-soft/45 p-4">
                  <button
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-surface-raised px-4 text-sm font-semibold text-accent shadow-sm disabled:opacity-55"
                    disabled={enhancing}
                    onClick={() => void suggestEdits()}
                    type="button"
                  >
                    {enhancing ? <LoaderCircle className="animate-spin" size={16} /> : <WandSparkles size={16} />}
                    {enhancing ? "Writing suggestions…" : "Polish title & summary"}
                  </button>
                  <p className="mt-2 text-xs leading-5 text-muted">
                    Your transcript is sent to Gemini only when you tap this. Nothing saves automatically.
                  </p>
                </div>
                <div className="flex flex-col gap-3 min-[380px]:flex-row">
                  <Button disabled={saving} onClick={() => void saveChanges()}>
                    {saving ? <LoaderCircle className="animate-spin" size={17} /> : <Check size={17} />}
                    {saving ? "Saving…" : "Save changes"}
                  </Button>
                  <Button onClick={() => setEditing(false)} variant="secondary">
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <h1 className="display-heading mt-8 max-w-3xl text-4xl leading-[1.03] font-semibold sm:text-6xl">
                  {draft.title}
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-8 text-muted sm:text-lg">
                  {draft.summary}
                </p>
                <div className="mt-9 rounded-r-2xl border-l-2 border-accent/40 bg-surface-muted/35 py-4 pr-4 pl-5 text-base leading-8 text-muted-strong sm:pl-7 sm:text-lg sm:leading-9">
                  {draft.transcript}
                </div>
              </>
            )}

            <div className="mt-8 flex flex-wrap gap-2">
              {draft.tags.map((tag) => (
                <span
                  className="rounded-full bg-surface-muted px-3 py-1.5 text-xs font-semibold text-muted-strong"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-9 grid gap-3 border-t border-border/60 pt-6 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
              <Button onClick={togglePlayback} variant="secondary">
                {isSpeaking ? <Pause size={17} /> : <Headphones size={17} />}
                <span className="sm:hidden">{isSpeaking ? "Stop" : "Listen"}</span>
                <span className="hidden sm:inline">
                  {isSpeaking ? "Stop narration" : "Hear narration"}
                </span>
              </Button>
              <Button onClick={() => setConfirmDelete(true)} variant="ghost">
                <Trash2 size={16} />
                Delete
              </Button>
            </div>

            <section className="mt-7 rounded-2xl border border-border bg-surface-muted/35 p-4 sm:p-5" id="reflection">
              <div className="flex items-start gap-3">
                <span className="icon-shell size-10 shrink-0 rounded-xl">
                  {reflecting ? <LoaderCircle className="animate-spin" size={17} /> : <Sparkles size={17} />}
                </span>
                <div>
                  <h2 className="text-sm font-semibold">A little AI perspective</h2>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Choose one gentle angle. Your memory text is sent to Gemini only after you tap.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {reflectionOptions.map((option) => (
                  <button
                    aria-pressed={reflectionFocus === option.prompt}
                    className={`min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition ${reflectionFocus === option.prompt ? "border-accent bg-accent text-accent-contrast" : "border-border bg-surface text-muted-strong hover:border-accent/35"}`}
                    disabled={reflecting}
                    key={option.label}
                    onClick={() => void reflect(option.prompt)}
                    type="button"
                  >
                    {reflecting && reflectionFocus === option.prompt ? "Reflecting…" : option.label}
                  </button>
                ))}
              </div>
            </section>

            {message ? (
              <p aria-live="polite" className="mt-4 rounded-2xl bg-surface-muted px-4 py-3 text-sm text-muted-strong">
                {message}
              </p>
            ) : null}

            <AnimatePresence>
              {reflection ? (
                <motion.section
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-7 rounded-2xl border border-accent/20 bg-accent-soft/55 p-5 sm:p-7"
                  initial={{ opacity: 0, y: 10 }}
                >
                  <p className="text-xs font-bold tracking-[0.15em] text-accent uppercase">
                    A gentle reflection
                  </p>
                  <h2 className="mt-3 text-2xl font-semibold tracking-[-0.04em]">
                    {reflection.headline}
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-muted-strong">{reflection.insight}</p>
                  <p className="mt-5 border-l-2 border-accent/40 pl-4 text-sm leading-7 font-medium">
                    {reflection.gentleQuestion}
                  </p>
                  <button
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-surface px-4 text-xs font-semibold text-accent shadow-sm"
                    onClick={toggleReflectionPlayback}
                    type="button"
                  >
                    {isReflectionSpeaking ? <Pause size={16} /> : <Volume2 size={16} />}
                    {isReflectionSpeaking ? "Stop reflection" : "Hear reflection"}
                  </button>
                </motion.section>
              ) : null}
            </AnimatePresence>
          </div>

          <aside className="relative order-2 h-52 overflow-hidden border-t border-[#e6d8ca] bg-[#fbf1e2] lg:h-auto lg:min-h-full lg:border-t-0 lg:border-l">
            <MemoryIllustration className="absolute inset-0 h-full w-full object-cover object-[center_58%] lg:object-center" variant="keepsakes" />
            <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between rounded-xl bg-white/90 px-3 py-2 text-[0.68rem] font-semibold text-[#57505a] shadow-sm">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full" style={{ backgroundColor: mood.orb }} />
                {mood.label} memory
              </span>
              <span>{draft.tags.length} themes</span>
            </div>
          </aside>
        </article>
      </div>

      <AnimatePresence>
        {confirmDelete ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[100] grid place-items-center bg-[#17111d]/70 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }}
          >
            <motion.div
              animate={{ scale: 1, y: 0 }}
              aria-labelledby="delete-memory-title"
              aria-modal="true"
              className="w-full max-w-md rounded-2xl bg-surface-raised p-6 shadow-float sm:p-8"
              initial={{ scale: 0.97, y: 12 }}
              ref={deleteDialogRef}
              role="dialog"
              tabIndex={-1}
            >
              <h2
                className="text-2xl font-semibold tracking-[-0.04em]"
                id="delete-memory-title"
              >
                Delete this memory?
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                This permanently removes the transcript, summary, and reflection. This action cannot be undone.
              </p>
              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button onClick={() => setConfirmDelete(false)} variant="secondary">
                  Keep memory
                </Button>
                <Button disabled={deleting} onClick={() => void deleteMemory()} variant="destructive">
                  {deleting ? <LoaderCircle className="animate-spin" size={17} /> : <Trash2 size={17} />}
                  {deleting ? "Deleting…" : "Delete permanently"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  );
}
