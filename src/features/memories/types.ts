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
  duration: string;
  emotionTags?: readonly string[];
  featured?: boolean;
  localOnly?: boolean;
}
