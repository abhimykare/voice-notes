"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  Headphones,
  Languages,
  LoaderCircle,
  LocateFixed,
  Mic,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  WandSparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { moodStyles } from "@/features/memories/data";
import { useVoiceCapture } from "@/features/voice/hooks/use-voice-capture";
import type {
  VoiceDraft,
  VoiceLanguage,
  VoiceSaveOutcome,
} from "@/features/voice/types";

const languages: readonly VoiceLanguage[] = [
  { label: "English (India)", value: "en-IN" },
  { label: "English (US)", value: "en-US" },
  { label: "हिन्दी", value: "hi-IN" },
  { label: "Español", value: "es-ES" },
  { label: "Français", value: "fr-FR" },
  { label: "Deutsch", value: "de-DE" },
];

interface VoiceCaptureProps {
  demo?: boolean;
  onClose?: () => void;
  onSaved?: (draft: VoiceDraft, outcome: VoiceSaveOutcome) => void;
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

  const finishSave = async () => {
    const savedDraft = capture.draft;
    const outcome = await capture.save();

    if (savedDraft && outcome) {
      window.setTimeout(() => onSaved?.(savedDraft, outcome), 1050);
    }
  };

  return (
    <div className="relative flex min-h-[min(760px,calc(100dvh-1rem-env(safe-area-inset-top)-env(safe-area-inset-bottom)))] w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-float sm:min-h-[720px]">
      <header className="relative z-10 flex min-h-16 items-center justify-between border-b border-border/50 px-4 sm:px-6">
        <button
          aria-label="Close voice capture"
          className="grid size-11 place-items-center rounded-xl text-muted transition hover:bg-surface-muted hover:text-foreground"
          onClick={onClose}
          type="button"
        >
          {capture.status === "review" ? <ArrowLeft size={20} /> : <X size={20} />}
        </button>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid size-7 place-items-center rounded-lg bg-accent text-accent-contrast">
            <Mic size={14} />
          </span>
          New memory
        </div>
        <div className="flex h-11 min-w-11 items-center justify-end">
          {capture.status === "listening" ? (
            <span className="inline-flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-500">
              <span className="size-2 animate-pulse rounded-full bg-red-500" />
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
            <span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-soft px-3 py-1.5 text-xs font-bold text-accent">
              <Sparkles size={14} />
              Private voice capture
            </span>
            <h2 className="display-heading mt-6 max-w-lg text-3xl leading-tight font-semibold text-foreground sm:text-5xl">
              What would you like to remember?
            </h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
              Speak naturally. Pauses are welcome, and you can edit every word before saving.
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
            <div className="mt-6 flex items-center gap-2 text-xs text-muted">
              <ShieldCheck size={15} />
              Audio stays on this device. When online, the transcript is sent to Gemini after you stop.
            </div>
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
              Your browser will ask once so MemoraVoice can hear and record this moment.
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
                  <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[0.6875rem] font-bold text-emerald-600">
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
                <p className="mt-4 text-xs leading-5 text-amber-700">
                  Live transcription is unavailable here. Your audio is still recording and can be edited afterward.
                </p>
              ) : null}
              {capture.error ? (
                <p className="mt-4 text-xs leading-5 text-amber-700">{capture.error}</p>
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

        {capture.status === "processing" ? (
          <motion.div
            animate={{ opacity: 1 }}
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0 }}
            key="processing"
          >
            <div className="relative grid size-28 place-items-center rounded-full bg-accent-soft text-accent">
              <LoaderCircle className="animate-spin" size={42} strokeWidth={1.6} />
              <WandSparkles className="absolute" size={22} />
            </div>
            <h2 className="mt-7 text-2xl font-semibold tracking-[-0.045em]">Shaping your memory</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              Refining the transcript, finding its feeling, and creating a gentle summary.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-2">
              {["Cleaning words", "Finding mood", "Writing summary"].map((step, index) => (
                <motion.span
                  animate={{ opacity: [0.45, 1, 0.45] }}
                  className="rounded-full border border-border bg-[color:var(--surface)] px-3 py-1.5 text-xs font-medium text-muted-strong"
                  key={step}
                  transition={{ delay: index * 0.18, duration: 1.4, repeat: Infinity }}
                >
                  {step}
                </motion.span>
              ))}
            </div>
          </motion.div>
        ) : null}

        {capture.status === "review" && capture.draft ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:px-8"
            initial={{ opacity: 0, y: 10 }}
            key="review"
          >
            <div className="mx-auto max-w-2xl">
              <div className="flex items-start gap-3 rounded-2xl bg-accent-soft/70 p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-white">
                  <Sparkles size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Your memory is ready to review</p>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Nothing is saved until it feels true to you.
                  </p>
                </div>
              </div>

              {capture.draft.audioUrl ? (
                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-border bg-[color:var(--surface-muted)]/35 p-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background">
                    <Headphones size={17} />
                  </span>
                  <audio className="h-10 min-w-0 flex-1" controls src={capture.draft.audioUrl}>
                    <track kind="captions" />
                  </audio>
                </div>
              ) : null}

              <label className="mt-6 block">
                <span className="text-xs font-bold tracking-[0.12em] text-muted uppercase">Title</span>
                <input
                  className="mt-2 w-full border-b border-border bg-transparent pb-3 text-2xl font-semibold tracking-[-0.04em] text-foreground outline-none focus:border-accent sm:text-3xl"
                  maxLength={140}
                  onChange={(event) =>
                    capture.setDraft({ ...capture.draft!, title: event.target.value })
                  }
                  value={capture.draft.title}
                />
              </label>

              <label className="mt-6 block">
                <span className="flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-muted uppercase">
                  <WandSparkles size={14} />
                  Emotional summary
                </span>
                <textarea
                  className="mt-2 min-h-24 w-full resize-none rounded-2xl border border-border bg-[color:var(--surface-muted)]/35 p-4 text-sm leading-6 text-foreground outline-none focus:border-accent"
                  maxLength={1200}
                  onChange={(event) =>
                    capture.setDraft({ ...capture.draft!, summary: event.target.value })
                  }
                  value={capture.draft.summary}
                />
              </label>

              <label className="mt-5 block">
                <span className="text-xs font-bold tracking-[0.12em] text-muted uppercase">
                  Transcript
                </span>
                <textarea
                  className="mt-2 min-h-32 w-full resize-y rounded-2xl border border-border bg-transparent p-4 text-sm leading-7 text-foreground outline-none focus:border-accent"
                  maxLength={30000}
                  onChange={(event) =>
                    capture.setDraft({ ...capture.draft!, transcript: event.target.value })
                  }
                  placeholder="Type what you want to remember…"
                  value={capture.draft.transcript}
                />
              </label>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${moodStyles[capture.draft.mood].className}`}
                >
                  <Sparkles size={13} />
                  {moodStyles[capture.draft.mood].label}
                </span>
                {capture.draft.tags.map((tag) => (
                  <span
                    className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-strong"
                    key={tag}
                  >
                    {tag}
                  </span>
                ))}
                <button
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-dashed border-accent/40 px-3 text-xs font-semibold text-accent"
                  onClick={capture.requestLocation}
                  type="button"
                >
                  <LocateFixed size={13} />
                  {capture.draft.location?.label ?? "Add location"}
                </button>
                {capture.draft.location ? (
                  <span className="text-[0.625rem] text-muted">
                    Place labels © OpenStreetMap contributors
                  </span>
                ) : null}
              </div>
              {capture.error ? (
                <p className="mt-3 text-xs leading-5 text-amber-700">{capture.error}</p>
              ) : null}

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border/60 pt-5 sm:flex-row sm:justify-end">
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-5 text-sm font-semibold text-muted-strong transition hover:bg-surface-muted"
                  onClick={capture.reset}
                  type="button"
                >
                  <RotateCcw size={16} />
                  Record again
                </button>
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-contrast shadow-[0_12px_28px_rgba(91,73,238,0.24)] transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-45"
                  disabled={
                    !capture.draft.title.trim() || !capture.draft.transcript.trim()
                  }
                  onClick={() => void finishSave()}
                  type="button"
                >
                  <Check size={17} />
                  Save this memory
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
            <span className="grid size-24 place-items-center rounded-full bg-amber-50 text-amber-600">
              <AlertCircle size={36} strokeWidth={1.7} />
            </span>
            <h2 className="mt-6 text-2xl font-semibold tracking-[-0.04em]">We couldn’t hear you yet</h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">{capture.error}</p>
            <button
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background"
              onClick={() => void capture.start()}
              type="button"
            >
              <Mic size={17} />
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

        {capture.status === "saved" ? (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center"
            initial={{ opacity: 0, scale: 0.96 }}
            key="saved"
          >
            <motion.span
              animate={{ scale: [0.8, 1.08, 1] }}
              className="grid size-24 place-items-center rounded-full bg-emerald-100 text-emerald-700"
            >
              <Check size={38} />
            </motion.span>
            <h2 className="mt-6 text-3xl font-semibold tracking-[-0.05em]">
              {demo
                ? "Saved in this demo"
                : capture.queuedForSync
                  ? "Saved on this device"
                  : "Memory held safely"}
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
              {demo
                ? "This local copy stays with the demo on this device and is included in your data exports."
                : capture.queuedForSync
                  ? "It will sync into your private story automatically when the connection and account service are ready."
                  : "It is now part of your story and ready whenever you want to return."}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
