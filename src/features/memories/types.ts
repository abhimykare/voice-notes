export type MemoryMood =
  | "calm"
  | "joyful"
  | "grateful"
  | "hopeful"
  | "reflective"
  | "nostalgic"
  | "sad"
  | "anxious"
  | "angry"
  | "neutral";

export interface MemoryEntry {
  id: string;
  title: string;
  summary: string;
  transcript: string;
  mood: MemoryMood;
  tags: readonly string[];
  location: string;
  recordedAt: string;
  recordedAtISO?: string;
  emotionTags?: readonly string[];
  localOnly?: boolean;
  /** ==> the speaker's local day for a diary page, as YYYY-MM-DD */
  diaryDate?: string;
  /** ==> one section per spoken session, in clock order */
  sections?: readonly { body: string; partOfDay: string; timeLabel: string }[];
}
