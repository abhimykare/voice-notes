"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AudioLines,
  ChevronDown,
  Copy,
  FileText,
  Headphones,
  MapPin,
  MoreHorizontal,
  Pause,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { moodStyles } from "@/features/memories/data";
import type { MemoryEntry } from "@/features/memories/types";

interface MemoryCardProps {
  memory: MemoryEntry;
  compact?: boolean;
  /** ==> lets the parent keep a valid heading outline (h2 directly under a page h1, h3 under a section h2) */
  headingLevel?: "h2" | "h3";
}

export function MemoryCard({
  memory,
  compact = false,
  headingLevel: Heading = "h3",
}: MemoryCardProps) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const mood = moodStyles[memory.mood];
  const detailsHref = `${pathname.startsWith("/app") ? "/app" : "/demo"}/memories/${memory.id}`;

  const togglePlayback = () => {
    if (!("speechSynthesis" in window)) {
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(memory.transcript);
    utterance.rate = 0.96;
    utterance.pitch = 1.02;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setIsSpeaking(true);
  };

  const copyMemory = async () => {
    try {
      await navigator.clipboard.writeText(
        `${memory.title}\n\n${memory.summary}\n\n${memory.transcript}`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    } finally {
      setMenuOpen(false);
    }
  };

  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );

  return (
    <motion.article
      className="premium-surface group relative overflow-hidden rounded-2xl p-5 transition-colors hover:border-accent/25 sm:p-6"
      initial={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true, margin: "-40px" }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: mood.orb }}
      />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="grid size-9 place-items-center rounded-xl border border-border/70 bg-surface-muted/70"
              style={{ color: mood.orb }}
            >
              <AudioLines size={16} />
            </span>
            <div>
              <span className="block text-[0.64rem] font-bold tracking-[0.1em] text-muted uppercase">
                {mood.label}
              </span>
              <span className="mt-0.5 block text-xs font-medium text-muted-strong">{memory.recordedAt}</span>
            </div>
          </div>
          <div className="relative">
            <button
              aria-expanded={menuOpen}
              aria-label={`More options for ${memory.title}`}
              className="grid size-11 place-items-center rounded-xl text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
              onClick={() => setMenuOpen((open) => !open)}
              type="button"
            >
              <MoreHorizontal size={19} />
            </button>
            <AnimatePresence>
              {menuOpen ? (
                <motion.div
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="absolute top-12 right-0 z-20 w-48 rounded-xl border border-border bg-surface-raised p-1.5 shadow-float"
                  exit={{ opacity: 0, scale: 0.97, y: -4 }}
                  initial={{ opacity: 0, scale: 0.97, y: -4 }}
                >
                  {memory.localOnly ? (
                    <span className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-muted">
                      <FileText size={15} />
                      Saved in this demo
                    </span>
                  ) : (
                    <Link
                      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-muted-strong hover:bg-surface-muted"
                      href={`${detailsHref}#reflection`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <FileText size={15} />
                      Open & reflect
                    </Link>
                  )}
                  <button
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-muted-strong hover:bg-surface-muted"
                    onClick={() => void copyMemory()}
                    type="button"
                  >
                    <Copy size={15} />
                    {copied ? "Copied" : "Copy memory"}
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <Heading className="display-heading mt-5 max-w-xl text-xl leading-tight font-semibold text-foreground sm:text-[1.35rem]">
          {memory.localOnly ? (
            memory.title
          ) : (
            <Link className="flex min-h-11 items-center rounded-sm hover:text-accent" href={detailsHref}>
              {memory.title}
            </Link>
          )}
        </Heading>
        <p className="mt-3 text-sm leading-6 text-muted sm:text-[0.9375rem]">
          {memory.summary}
        </p>

        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.32, ease: "easeOut" }}
            >
              <div className="mt-5 border-l-2 border-accent/25 pl-4 text-sm leading-7 text-muted-strong">
                {memory.transcript}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {!compact ? (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${mood.className}`}
            >
              <Sparkles size={13} />
              {mood.label}
            </span>
            {memory.tags.map((tag) => (
              <span
                className="rounded-full border border-border/80 bg-surface-muted/55 px-3 py-1.5 text-xs font-medium text-muted-strong"
                key={tag}
              >
                {tag}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted">
            <MapPin aria-hidden="true" className="shrink-0" size={14} />
            <span className="truncate">{memory.location}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              aria-label={isSpeaking ? "Stop narrated playback" : "Hear memory narration"}
              className="grid size-11 place-items-center rounded-xl text-accent transition-colors hover:bg-accent-soft"
              onClick={togglePlayback}
              type="button"
            >
              {isSpeaking ? <Pause size={17} /> : <Headphones size={17} />}
            </button>
            <button
              aria-expanded={expanded}
              className="flex h-11 items-center gap-1 rounded-xl px-3 text-xs font-semibold text-muted-strong transition-colors hover:bg-surface-muted"
              onClick={() => setExpanded((value) => !value)}
              type="button"
            >
              {expanded ? "Close" : "Read"}
              <ChevronDown
                className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                size={15}
              />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
