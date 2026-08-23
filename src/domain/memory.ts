export const memoryMoods = [
  "joyful",
  "calm",
  "grateful",
  "reflective",
  "hopeful",
  "nostalgic",
  "sad",
  "anxious",
  "angry",
  "neutral",
] as const;

export type MemoryMood = (typeof memoryMoods)[number];

export const memoryProcessingStatuses = [
  "draft",
  "processing",
  "ready",
  "failed",
] as const;

export type MemoryProcessingStatus =
  (typeof memoryProcessingStatuses)[number];

export interface MemoryLocation {
  accuracy?: number;
  label: string;
  latitude?: number;
  longitude?: number;
}

export interface MemoryDiaryEntry {
  partOfDay: string;
  recordedAt: string;
  timeLabel: string;
}

export interface Memory {
  audioUrl?: string;
  confidence?: number;
  createdAt: string;
  /** ==> present on diary pages: the speaker's local calendar day as YYYY-MM-DD */
  diaryDate?: string;
  /** ==> the spoken sessions folded into this page, earliest first */
  entries: MemoryDiaryEntry[];
  /** ==> the written page, one section per spoken session */
  sections: { body: string; partOfDay: string; timeLabel: string }[];
  emotionTags: string[];
  favorite: boolean;
  id: string;
  language: string;
  location?: MemoryLocation;
  mood: MemoryMood;
  processingStatus: MemoryProcessingStatus;
  rawTranscript: string;
  recordedAt: string;
  refinedTranscript: string;
  summary: string;
  tags: string[];
  title: string;
  updatedAt: string;
}

export interface ProcessedMemoryContent {
  emotionTags: string[];
  mood: MemoryMood;
  refinedTranscript: string;
  summary: string;
  tags: string[];
  title: string;
}

export interface MemoryReflection {
  gentleQuestion: string;
  headline: string;
  insight: string;
  themes: string[];
}

export interface MemoryListResult {
  items: Memory[];
  pagination: {
    hasMore: boolean;
    limit: number;
    page: number;
    total: number;
  };
}
