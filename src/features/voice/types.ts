import type { MemoryLocation } from "@/domain/memory";
import type { ReflectionTone } from "@/features/settings/store/theme-store";

export type VoiceCaptureStatus =
  | "idle"
  | "requesting"
  | "listening"
  /** ==> the transcript is with the writing model and the day's page is being saved */
  | "writing"
  /** ==> nothing was heard, so the speaker can type the entry instead */
  | "review"
  | "saved"
  | "error";

export type VoiceSaveOutcome = "queued" | "stored";

/** ==> one spoken session, before it becomes part of a diary page */
export interface VoiceDraft {
  audioUrl?: string;
  confidence?: number;
  /** ==> the speaker's local calendar day, captured when they spoke */
  diaryDate: string;
  language: string;
  location?: MemoryLocation;
  recordedAt: string;
  /** ==> the speaker's local clock time, such as "9:30 AM" */
  timeLabel: string;
  tone: ReflectionTone;
  transcript: string;
}

/** ==> the saved diary page returned after a session is folded in */
export interface DiaryPage {
  entries: { partOfDay: string; recordedAt: string; timeLabel: string }[];
  id: string;
  mood: string;
  sections: { body: string; partOfDay: string; timeLabel: string }[];
  summary: string;
  title: string;
}

export interface VoiceLanguage {
  label: string;
  value: string;
}
