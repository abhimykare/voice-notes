"use client";

import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  CloudOff,
  Languages,
  LoaderCircle,
  LocateFixed,
  Mic,
  NotebookPen,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { Loader, VoiceWaveLoader } from "@/components/ui/loader";
import { DiaryPageView } from "@/features/memories/components/diary-page-view";
import { useVoiceCapture } from "@/features/voice/hooks/use-voice-capture";
import type { VoiceLanguage, VoiceSaveOutcome } from "@/features/voice/types";

const languages: readonly VoiceLanguage[] = [
  { label: "English (India)", value: "en-IN" },
  { label: "English (US)", value: "en-US" },
  { label: "हिन्दी", value: "hi-IN" },
  { label: "Español", value: "es-ES" },
  { label: "Français", value: "fr-FR" },
  { label: "Deutsch", value: "de-DE" },
];

const writingSteps = [
  "Reading what you said",
  "Writing it into your diary",
  "Adding it to today's page",
] as const;

interface VoiceCaptureProps {
  demo?: boolean;
  onClose?: () => void;
  onSaved?: (outcome: VoiceSaveOutcome) => void;
  queueScope: string;
}

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function VoiceCapture({
  demo = false,
  onClose,
  onSaved,
  queueScope,
}: VoiceCaptureProps) {
  const capture = useVoiceCapture(queueScope, demo);
  const isBusy = capture.status === "writing";

  // ==> writing keeps the speaker on the saved page so they can read what was written; Done closes it
  const writeTypedEntry = () => {
    void capture.save();
  };

  return (
    <div className="relative flex min-h-[min(760px,calc(100dvh-1rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-float sm:min-h-[720px]">
      <header className="relative z-10 flex min-h-16 items-center justify-between border-b border-border/50 px-4 sm:px-6">
        <button
          aria-label={capture.status === "saved" ? "Close diary entry" : "Close voice capture"}
          className="grid size-11 place-items-center rounded-xl text-muted transition hover:bg-surface-muted hover:text-foreground disabled:opacity-40"
          disabled={isBusy}
          onClick={onClose}
          type="button"
        >
          {capture.status === "review" ? <ArrowLeft size={20} /> : <X size={20} />}
        </button>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-accent text-accent-contrast">
            <NotebookPen size={14} />
          </span>
          {capture.status === "saved" ? "Today's diary" : "New entry"}
        </div>
        <div className="flex h-11 min-w-11 items-center justify-end">
          {capture.status === "listening" ? (
            <span className="inline-flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-600 dark:text-red-400">
              <span className="size-2 animate-pulse rounded-full bg-current" />
              REC
            </span>
          ) : null}
        </div>
      </header>

      <AnimatePresence mode="wait">
        {capture.status === "idle" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-10 text-center"
            exit={{ opacity: 0, y: -12 }}
            initial={{ opacity: 0, y: 12 }}
            key="idle"
          >
            <MemoryIllustration
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-44 w-full object-cover opacity-15 [mask-image:linear-gradient(to_bottom,black,transparent)]"
              variant="microphone"
            />
            <span className="relative inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent">
              <Sparkles size={14} />
              Speak your diary
            </span>
            <h2 className="display-heading mt-6 max-w-lg text-3xl leading-tight font-semibold text-foreground sm:text-5xl">
              What happened today?
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
              Say it the way you would tell a friend. MemoraVoice writes it into
              today’s diary page for you.
            </p>

            <motion.button
              aria-label="Start recording"
              className="mt-8 grid size-24 place-items-center rounded-full bg-accent text-accent-contrast shadow-card transition hover:bg-accent-strong sm:size-28"
              onClick={() => void capture.start()}
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
            >
              <Mic size={36} strokeWidth={1.8} />
            </motion.button>
            <p className="mt-4 text-sm font-semibold text-foreground">Tap to begin</p>
            <p className="mt-1 text-xs text-muted">The microphone prompt appears after this tap.</p>

            <label className="mt-8 flex min-h-12 items-center gap-2 rounded-xl border border-border bg-surface-muted/45 px-4 text-sm text-muted-strong">
              <Languages size={17} />
              <span className="sr-only">Recording language</span>
              <select
                className="bg-transparent pr-2 font-medium outline-none"
                onChange={(event) => capture.setLanguage(event.target.value)}
                value={capture.language}
              >
                {languages.map((language) => (
                  <option key={language.value} value={language.value}>
                    {language.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-6 flex items-center gap-2 text-xs text-muted">
              <ShieldCheck size={15} />
              Your audio stays on this device. Only the words are written up.
            </p>
          </motion.div>
        ) : null}

        {capture.status === "requesting" ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0 }}
            key="requesting"
          >
            <span className="grid size-24 place-items-center rounded-full bg-accent-soft text-accent">
              <Mic className="animate-pulse" size={34} />
            </span>
            <h2 className="mt-6 text-2xl font-semibold tracking-[-0.04em]">Allow microphone access</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Your browser will ask once so MemoraVoice can hear this entry.
            </p>
          </motion.div>
        ) : null}

        {capture.status === "listening" ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="relative z-10 flex flex-1 flex-col px-5 py-8 sm:px-10"
            initial={{ opacity: 0 }}
            key="listening"
          >
            <div className="text-center">
              <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">I’m listening</p>
              <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-foreground">
                {formatDuration(capture.elapsedSeconds)}
              </p>
            </div>

            <div
              aria-label="Live voice activity"
              className="mx-auto mt-8 flex h-28 w-full max-w-md items-center justify-center gap-2 rounded-2xl border border-accent/10 bg-accent-soft/55 px-6"
              role="img"
            >
              {capture.levels.map((level, index) => (
                <motion.span
                  animate={{ height: `${Math.round(18 + level * 66)}px` }}
                  className="w-2 rounded-full bg-accent sm:w-2.5"
                  key={index}
                  transition={{ duration: 0.09 }}
                />
              ))}
            </div>

            <div className="mx-auto mt-8 min-h-40 w-full max-w-2xl rounded-2xl border border-border/70 bg-surface-raised/65 p-5 text-left sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold tracking-[0.12em] text-muted uppercase">
                  Live transcript
                </span>
                {capture.confidence ? (
                  <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[0.6875rem] font-bold text-emerald-700 dark:text-emerald-300">
                    {Math.round(capture.confidence * 100)}% clear
                  </span>
                ) : null}
              </div>
              <p aria-live="polite" className="mt-4 text-base leading-7 text-foreground sm:text-lg">
                {capture.finalTranscript ? `${capture.finalTranscript} ` : null}
                <span className="text-muted">
                  {capture.interimTranscript || "Your words will appear here as you speak…"}
                </span>
              </p>
              {!capture.speechSupported ? (
                <p className="mt-4 text-xs leading-5 text-amber-700 dark:text-amber-300">
                  Live transcription is unavailable here. Your audio is still recording and you can type instead afterwards.
                </p>
              ) : null}
              {capture.error ? (
                <p className="mt-4 text-xs leading-5 text-amber-700 dark:text-amber-300">{capture.error}</p>
              ) : null}
            </div>

            <div className="mt-auto flex flex-col items-center pt-8">
              <motion.button
                aria-label="Stop recording"
                className="grid size-20 place-items-center rounded-full bg-foreground text-background shadow-[0_18px_42px_rgba(30,22,38,0.24)]"
                onClick={capture.stop}
                type="button"
                whileTap={{ scale: 0.94 }}
              >
                <Square fill="currentColor" size={23} />
              </motion.button>
              <span className="mt-3 text-xs font-semibold text-muted">Tap when you’re finished</span>
            </div>
          </motion.div>
        ) : null}

        {capture.status === "writing" ? (
          <motion.div
            animate={{ opacity: 1 }}
            aria-busy="true"
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0 }}
            key="writing"
            role="status"
          >
            <div className="relative grid size-28 place-items-center">
              <Loader className="absolute inset-0 m-auto" size="lg" />
              <BookOpen className="text-accent" size={30} />
            </div>
            <h2 className="display-heading mt-7 text-2xl font-semibold sm:text-3xl">
              Writing your diary
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Turning what you said into today’s page. This usually takes a
              few seconds.
            </p>
            <ul className="mt-7 flex flex-col items-center gap-2">
              {writingSteps.map((step, index) => (
                <motion.li
                  animate={{ opacity: [0.35, 1, 0.35] }}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-muted-strong"
                  key={step}
                  transition={{ delay: index * 0.35, duration: 1.8, repeat: Infinity }}
                >
                  {step}
                </motion.li>
              ))}
            </ul>
            <VoiceWaveLoader className="mt-8 h-6 text-accent" />
          </motion.div>
        ) : null}

        {capture.status === "review" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:px-8"
            initial={{ opacity: 0, y: 10 }}
            key="review"
          >
            <div className="mx-auto max-w-2xl">
              <div className="flex items-start gap-3 rounded-2xl bg-accent-soft/70 p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-contrast">
                  <NotebookPen size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Type today’s entry instead
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    We didn’t catch any words. Write it here and MemoraVoice
                    will turn it into your diary page.
                  </p>
                </div>
              </div>

              <label className="mt-6 block">
                <span className="text-xs font-bold tracking-[0.12em] text-muted uppercase">
                  What happened?
                </span>
                <textarea
                  autoFocus
                  className="mt-2 min-h-52 w-full resize-y rounded-2xl border border-border bg-surface-raised p-4 text-base leading-7 text-foreground outline-none focus:border-accent"
                  maxLength={30_000}
                  onChange={(event) =>
                    capture.setDraft(
                      capture.draft
                        ? { ...capture.draft, transcript: event.target.value }
                        : capture.draft,
                    )
                  }
                  placeholder="Tell your diary about your day…"
                  value={capture.draft?.transcript ?? ""}
                />
              </label>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <button
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-accent/40 px-3.5 text-xs font-semibold text-accent"
                  onClick={capture.requestLocation}
                  type="button"
                >
                  <LocateFixed size={13} />
                  {capture.draft?.location?.label ?? "Add location"}
                </button>
                {capture.draft?.location ? (
                  <span className="text-[0.625rem] text-muted">
                    Place labels © OpenStreetMap contributors
                  </span>
                ) : null}
              </div>
              {capture.error ? (
                <p
                  aria-live="polite"
                  className="mt-3 text-xs leading-5 text-amber-700 dark:text-amber-300"
                >
                  {capture.error}
                </p>
              ) : null}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:justify-end">
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold text-muted-strong transition hover:bg-surface-muted"
                  onClick={capture.reset}
                  type="button"
                >
                  <RotateCcw size={16} />
                  Record instead
                </button>
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-contrast shadow-sm transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-45"
                  disabled={!capture.draft?.transcript.trim()}
                  onClick={writeTypedEntry}
                  type="button"
                >
                  <NotebookPen size={17} />
                  Write my diary
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}

        {capture.status === "saved" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:px-8"
            initial={{ opacity: 0, y: 10 }}
            key="saved"
          >
            <div className="mx-auto max-w-2xl">
              <div
                aria-live="polite"
                className={`flex items-start gap-3 rounded-2xl p-4 ${capture.queuedForSync ? "bg-amber-500/10" : "bg-emerald-500/10"}`}
                role="status"
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-xl ${capture.queuedForSync ? "bg-amber-500/20 text-amber-700 dark:text-amber-300" : "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"}`}
                >
                  {capture.queuedForSync ? <CloudOff size={17} /> : <Check size={17} />}
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {capture.queuedForSync
                      ? "Saved on this device"
                      : capture.merged
                        ? "Added to today's page"
                        : "Today's page is started"}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    {capture.queuedForSync
                      ? capture.error ??
                        "It will be written into your diary as soon as you are back online."
                      : capture.merged
                        ? "Your new entry was merged into the diary you already wrote today."
                        : "This is the first entry of the day. Anything you add later joins the same page."}
                  </p>
                </div>
              </div>

              {capture.page ? (
                <DiaryPageView className="mt-6" page={capture.page} />
              ) : null}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:justify-end">
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold text-muted-strong transition hover:bg-surface-muted"
                  onClick={capture.reset}
                  type="button"
                >
                  <Mic size={16} />
                  Add another entry
                </button>
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-contrast shadow-sm transition hover:bg-accent-strong"
                  onClick={() =>
                    onSaved?.(capture.queuedForSync ? "queued" : "stored")
                  }
                  type="button"
                >
                  <Check size={17} />
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}

        {capture.status === "error" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0, y: 10 }}
            key="error"
          >
            <span className="grid size-24 place-items-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-300">
              <AlertCircle size={36} strokeWidth={1.7} />
            </span>
            <h2 className="mt-6 text-2xl font-semibold tracking-[-0.04em]">We couldn’t hear you yet</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">{capture.error}</p>
            <button
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
              onClick={() => void capture.start()}
              type="button"
            >
              {capture.status === "error" ? <Mic size={17} /> : <LoaderCircle className="animate-spin" size={17} />}
              Try again
            </button>
            <button
              className="mt-3 min-h-11 px-4 text-sm font-semibold text-accent"
              onClick={capture.typeInstead}
              type="button"
            >
              Type instead
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
