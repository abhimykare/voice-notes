import { z } from "zod";

import { memoryMoods, type MemoryMood } from "@/domain/memory";

/** ==> the four layers a single day can gather, in the order they are written */
export const partsOfDay = ["morning", "afternoon", "evening", "night"] as const;

export type PartOfDay = (typeof partsOfDay)[number];

export interface DiarySection {
  body: string;
  partOfDay: PartOfDay;
  timeLabel: string;
}

/** ==> the whole page for a day, as stored */
export interface DiaryComposition {
  emotionTags: string[];
  mood: MemoryMood;
  sections: DiarySection[];
  summary: string;
  tags: string[];
  title: string;
}

/**
 * ==> what the model returns for one new session
 * ==> only the new section is written; earlier sections are kept verbatim by the server, which keeps
 * ==> latency flat as a day grows and makes it impossible for a later call to rewrite what was already saved
 */
export interface DiaryEntryComposition {
  emotionTags: string[];
  mood: MemoryMood;
  newSection: DiarySection;
  summary: string;
  tags: string[];
  title: string;
}

export interface DiaryCompositionInput {
  diaryDate: string;
  /** ==> the page written so far for this date, omitted for the day's first session */
  existing?: DiaryComposition;
  language: string;
  partOfDay: PartOfDay;
  timeLabel: string;
  tone: string;
  transcript: string;
}

const trimmedText = (minimum: number, maximum: number) =>
  z.string().trim().min(minimum).max(maximum);

const tagSchema = trimmedText(1, 40).transform((value) => value.toLowerCase());

export const diarySectionSchema = z
  .object({
    body: trimmedText(1, 12_000),
    partOfDay: z.enum(partsOfDay),
    timeLabel: trimmedText(1, 20),
  })
  .strict();

/** ==> the shape the model must return for one new spoken session */
export const diaryEntryCompositionSchema = z
  .object({
    emotionTags: z.array(tagSchema).max(8).default([]),
    mood: z.enum(memoryMoods).default("neutral"),
    newSection: diarySectionSchema,
    summary: z.string().trim().max(1_200).default(""),
    tags: z.array(tagSchema).max(12).default([]),
    title: trimmedText(1, 140),
  })
  .strict();

/** ==> the local calendar day the entry belongs to, as YYYY-MM-DD in the speaker's own time zone */
export const diaryDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "diaryDate must look like YYYY-MM-DD")
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime()), {
    message: "diaryDate must be a real calendar date.",
  });

export const diaryEntryCreateSchema = z
  .object({
    clientRequestId: trimmedText(8, 100).optional(),
    diaryDate: diaryDateSchema,
    language: trimmedText(2, 35).default("en-US"),
    location: z
      .object({
        accuracy: z.number().nonnegative().max(100_000).optional(),
        label: trimmedText(1, 160),
        latitude: z.number().min(-90).max(90).optional(),
        longitude: z.number().min(-180).max(180).optional(),
      })
      .strict()
      .optional(),
    recordedAt: z.iso.datetime().optional(),
    /** ==> the speaker's own clock time, so the page never guesses a server time zone */
    timeLabel: trimmedText(1, 20),
    tone: z.enum(["gentle", "concise", "warm", "reflective"]).default("warm"),
    transcript: trimmedText(3, 30_000),
  })
  .strict();

export type DiaryEntryCreateInput = z.infer<typeof diaryEntryCreateSchema>;

/** ==> derives the layer of the day from a 24-hour clock hour */
export function partOfDayFromHour(hour: number): PartOfDay {
  if (hour < 12) {
    return "morning";
  }

  if (hour < 17) {
    return "afternoon";
  }

  return hour < 21 ? "evening" : "night";
}

/** ==> reads "9:30 AM", "21:05", or "9:30 pm" into a 24-hour hour, defaulting to midday when unclear */
export function hourFromTimeLabel(timeLabel: string) {
  const match = /^(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?/.exec(timeLabel.trim());

  if (!match) {
    return 12;
  }

  let hour = Number(match[1]);
  const meridiem = match[3]?.toLowerCase();

  if (meridiem === "pm" && hour < 12) {
    hour += 12;
  }

  if (meridiem === "am" && hour === 12) {
    hour = 0;
  }

  return hour >= 0 && hour <= 23 ? hour : 12;
}

/** ==> keeps a day's sections in clock order once a new one is added */
export function orderSections(sections: readonly DiarySection[]) {
  return [...sections].sort(
    (first, second) =>
      hourFromTimeLabel(first.timeLabel) - hourFromTimeLabel(second.timeLabel),
  );
}

/** ==> joins a day's sections into one plain-text page for search, narration, and export */
export function diaryBodyText(sections: readonly DiarySection[]) {
  return sections
    .map((section) => `${section.timeLabel}\n${section.body}`)
    .join("\n\n");
}
