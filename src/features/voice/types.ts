import type {
  MemoryLocation,
  MemoryProcessingStatus,
} from "@/domain/memory";
import type { MemoryMood } from "@/features/memories/types";

export type VoiceCaptureStatus =
  | "idle"
  | "requesting"
  | "listening"
  | "processing"
  | "review"
  | "saved"
  | "error";

export type VoiceSaveOutcome = "queued" | "stored";

export interface VoiceDraft {
  audioUrl?: string;
  confidence?: number;
  emotionTags: string[];
  language: string;
  location?: MemoryLocation;
  mood: MemoryMood;
  processingStatus: MemoryProcessingStatus;
  rawTranscript: string;
  recordedAt: string;
  summary: string;
  tags: string[];
  title: string;
  transcript: string;
}

export interface VoiceLanguage {
  label: string;
  value: string;
}
