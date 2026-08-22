import { z } from "zod";

import {
  memoryMoods,
  memoryProcessingStatuses,
} from "@/domain/memory";

const trimmedText = (minimum: number, maximum: number) =>
  z.string().trim().min(minimum).max(maximum);

const tagSchema = trimmedText(1, 40).transform((value) => value.toLowerCase());

const audioUrlSchema = z
  .url()
  .max(2_048)
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol), {
    message: "Audio URL must use HTTP or HTTPS.",
  });

export const memoryLocationSchema = z
  .object({
    accuracy: z.number().nonnegative().max(100_000).optional(),
    label: trimmedText(1, 160),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .strict()
  .refine(
    (location) =>
      (location.latitude === undefined) ===
      (location.longitude === undefined),
    {
      message: "Latitude and longitude must be provided together.",
      path: ["latitude"],
    },
  );

const memoryCreateBaseSchema = z
  .object({
    audioUrl: audioUrlSchema.optional(),
    clientRequestId: trimmedText(8, 100).optional(),
    confidence: z.number().min(0).max(1).optional(),
    emotionTags: z.array(tagSchema).max(8).default([]),
    favorite: z.boolean().default(false),
    language: trimmedText(2, 35).default("en-US"),
    location: memoryLocationSchema.optional(),
    mood: z.enum(memoryMoods).default("neutral"),
    processingStatus: z.enum(memoryProcessingStatuses).default("draft"),
    rawTranscript: z.string().trim().max(30_000).default(""),
    recordedAt: z.iso.datetime().optional(),
    refinedTranscript: z.string().trim().max(30_000).default(""),
    summary: z.string().trim().max(1_200).default(""),
    tags: z.array(tagSchema).max(12).default([]),
    title: trimmedText(1, 140),
  })
  .strict();

export const memoryCreateSchema = memoryCreateBaseSchema.refine(
    (memory) =>
      memory.rawTranscript.length > 0 || memory.refinedTranscript.length > 0,
    {
      message: "A raw or refined transcript is required.",
      path: ["rawTranscript"],
    },
  );

export const memoryUpdateSchema = z
  .object({
    audioUrl: audioUrlSchema.optional(),
    confidence: z.number().min(0).max(1).optional(),
    emotionTags: z.array(tagSchema).max(8).optional(),
    favorite: z.boolean().optional(),
    language: trimmedText(2, 35).optional(),
    location: memoryLocationSchema.optional(),
    mood: z.enum(memoryMoods).optional(),
    processingStatus: z.enum(memoryProcessingStatuses).optional(),
    rawTranscript: z.string().trim().min(1).max(30_000).optional(),
    recordedAt: z.iso.datetime().optional(),
    refinedTranscript: z.string().trim().min(1).max(30_000).optional(),
    summary: z.string().trim().max(1_200).optional(),
    tags: z.array(tagSchema).max(12).optional(),
    title: trimmedText(1, 140).optional(),
  })
  .strict()
  .refine((memory) => Object.keys(memory).length > 0, {
    message: "At least one field is required.",
  });

export const memoryListQuerySchema = z
  .object({
    favorite: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    from: z.iso.datetime().optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    mood: z.enum(memoryMoods).optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    search: z.string().trim().max(100).optional(),
    tag: tagSchema.optional(),
    to: z.iso.datetime().optional(),
  })
  .strict()
  .refine(
    (query) =>
      query.from === undefined ||
      query.to === undefined ||
      new Date(query.from) <= new Date(query.to),
    {
      message: "The from date must be before the to date.",
      path: ["from"],
    },
  );

export const processTranscriptSchema = z
  .object({
    language: trimmedText(2, 35).default("en-US"),
    tone: z
      .enum(["gentle", "concise", "warm", "reflective"])
      .default("warm"),
    transcript: trimmedText(3, 30_000),
  })
  .strict();

export const processedMemoryContentSchema = z
  .object({
    emotionTags: z.array(tagSchema).max(8),
    mood: z.enum(memoryMoods),
    refinedTranscript: trimmedText(1, 30_000),
    summary: trimmedText(1, 1_200),
    tags: z.array(tagSchema).max(12),
    title: trimmedText(1, 140),
  })
  .strict();

export const memoryReflectionSourceSchema = z
  .object({
    emotionTags: z.array(tagSchema).max(8).default([]),
    mood: z.enum(memoryMoods).default("neutral"),
    refinedTranscript: trimmedText(1, 30_000),
    summary: z.string().trim().max(1_200).default(""),
    title: trimmedText(1, 140),
  })
  .strict();

export const reflectMemorySchema = z
  .object({
    memory: memoryReflectionSourceSchema.optional(),
    memoryId: z.string().trim().regex(/^[a-f\d]{24}$/i).optional(),
    prompt: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine(
    (input) =>
      (input.memory === undefined) !== (input.memoryId === undefined),
    {
      message: "Provide either memory or memoryId, but not both.",
      path: ["memoryId"],
    },
  );

export const memoryReflectionSchema = z
  .object({
    gentleQuestion: trimmedText(1, 500),
    headline: trimmedText(1, 160),
    insight: trimmedText(1, 2_000),
    themes: z.array(tagSchema).min(1).max(8),
  })
  .strict();

export type MemoryCreateInput = z.infer<typeof memoryCreateSchema>;
export type MemoryListQuery = z.infer<typeof memoryListQuerySchema>;
export type MemoryUpdateInput = z.infer<typeof memoryUpdateSchema>;
export type ProcessTranscriptInput = z.infer<typeof processTranscriptSchema>;
export type ReflectMemoryInput = z.infer<typeof reflectMemorySchema>;
