import type { QueryFilter, UpdateQuery } from "mongoose";
import { isValidObjectId } from "mongoose";

import {
  type DiaryComposition,
  type DiaryEntryComposition,
  type DiaryEntryCreateInput,
  diaryBodyText,
  hourFromTimeLabel,
  orderSections,
  partOfDayFromHour,
} from "@/domain/diary";
import type { Memory, MemoryListResult } from "@/domain/memory";
import type {
  MemoryCreateInput,
  MemoryListQuery,
  MemoryUpdateInput,
} from "@/domain/memory-validation";
import { ApiError } from "@/lib/api/errors";
import { connectToDatabase } from "@/lib/db/mongoose";
import {
  MemoryModel,
  type MemoryDocument,
  type MemoryRecord,
} from "@/models/memory";

function serializeMemory(memory: MemoryDocument): Memory {
  return {
    audioUrl: memory.audioUrl,
    confidence: memory.confidence,
    createdAt: memory.createdAt.toISOString(),
    diaryDate: memory.diaryDate,
    entries: (memory.entries ?? []).map((entry) => ({
      partOfDay: entry.partOfDay,
      recordedAt: entry.recordedAt.toISOString(),
      timeLabel: entry.timeLabel,
    })),
    sections: (memory.sections ?? []).map((section) => ({
      body: section.body,
      partOfDay: section.partOfDay,
      timeLabel: section.timeLabel,
    })),
    emotionTags: [...memory.emotionTags],
    favorite: memory.favorite,
    id: memory.id,
    language: memory.language,
    location: memory.location
      ? {
          accuracy: memory.location.accuracy,
          label: memory.location.label,
          latitude: memory.location.latitude,
          longitude: memory.location.longitude,
        }
      : undefined,
    mood: memory.mood,
    processingStatus: memory.processingStatus,
    rawTranscript: memory.rawTranscript,
    recordedAt: memory.recordedAt.toISOString(),
    refinedTranscript: memory.refinedTranscript,
    summary: memory.summary,
    tags: [...memory.tags],
    title: memory.title,
    updatedAt: memory.updatedAt.toISOString(),
  };
}

function safeSearchExpression(search: string) {
  return search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assertMemoryId(id: string) {
  if (!isValidObjectId(id)) {
    throw new ApiError(404, "MEMORY_NOT_FOUND", "Memory not found.");
  }
}

function isDuplicateKeyError(error: unknown): error is { code: number } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11_000
  );
}

export async function listMemories(
  ownerId: string,
  query: MemoryListQuery,
): Promise<MemoryListResult> {
  await connectToDatabase();

  const filter: QueryFilter<MemoryRecord> = { ownerId };

  if (query.favorite !== undefined) {
    filter.favorite = query.favorite;
  }

  if (query.mood) {
    filter.mood = query.mood;
  }

  if (query.tag) {
    filter.tags = query.tag;
  }

  if (query.from || query.to) {
    filter.recordedAt = {
      ...(query.from ? { $gte: new Date(query.from) } : {}),
      ...(query.to ? { $lte: new Date(query.to) } : {}),
    };
  }

  if (query.search) {
    const expression = new RegExp(safeSearchExpression(query.search), "i");
    filter.$or = [
      { title: expression },
      { summary: expression },
      { refinedTranscript: expression },
      { tags: expression },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [documents, total] = await Promise.all([
    MemoryModel.find(filter)
      .sort({ recordedAt: -1, _id: -1 })
      .skip(skip)
      .limit(query.limit)
      .exec(),
    MemoryModel.countDocuments(filter).exec(),
  ]);

  return {
    items: documents.map((memory) => serializeMemory(memory as MemoryDocument)),
    pagination: {
      hasMore: skip + documents.length < total,
      limit: query.limit,
      page: query.page,
      total,
    },
  };
}

/** ==> the page as the writing model needs to see it when extending an existing day */
function toComposition(memory: MemoryDocument): DiaryComposition | undefined {
  if (!memory.sections?.length) {
    return undefined;
  }

  return {
    emotionTags: [...memory.emotionTags],
    mood: memory.mood,
    sections: memory.sections.map((section) => ({
      body: section.body,
      partOfDay: section.partOfDay,
      timeLabel: section.timeLabel,
    })),
    summary: memory.summary,
    tags: [...memory.tags],
    title: memory.title,
  };
}

export async function findDiaryDay(ownerId: string, diaryDate: string) {
  await connectToDatabase();

  const document = (await MemoryModel.findOne({
    diaryDate,
    ownerId,
  }).exec()) as MemoryDocument | null;

  return document;
}

export async function getDiaryDay(ownerId: string, diaryDate: string) {
  const document = await findDiaryDay(ownerId, diaryDate);

  return document ? serializeMemory(document) : null;
}

interface DiaryDayContext {
  existing?: DiaryComposition;
  /** ==> set when this exact session was already folded in, so a retry is a no-op */
  alreadyStored?: Memory;
}

/**
 * ==> loads the day's page so the caller can ask the model to extend it
 * ==> a repeated clientRequestId short-circuits, which keeps offline retries from duplicating a session
 */
export async function readDiaryDayContext(
  ownerId: string,
  input: DiaryEntryCreateInput,
): Promise<DiaryDayContext> {
  const document = await findDiaryDay(ownerId, input.diaryDate);

  if (!document) {
    return {};
  }

  if (
    input.clientRequestId &&
    document.entries?.some(
      (entry) => entry.clientRequestId === input.clientRequestId,
    )
  ) {
    return { alreadyStored: serializeMemory(document) };
  }

  return { existing: toComposition(document) };
}

/**
 * ==> appends the newly written section to the day's page and refreshes the day-level fields
 * ==> earlier sections are carried over verbatim, so a later entry can never rewrite what was already saved
 */
export async function saveDiaryDay(
  ownerId: string,
  input: DiaryEntryCreateInput,
  composition: DiaryEntryComposition,
  existingSections: DiaryComposition["sections"] = [],
): Promise<Memory> {
  await connectToDatabase();

  const recordedAt = input.recordedAt ? new Date(input.recordedAt) : new Date();
  const partOfDay = partOfDayFromHour(hourFromTimeLabel(input.timeLabel));
  const sections = orderSections([...existingSections, composition.newSection]);
  const entry = {
    clientRequestId: input.clientRequestId,
    partOfDay,
    rawTranscript: input.transcript,
    recordedAt,
    timeLabel: input.timeLabel,
  };
  const update: UpdateQuery<MemoryRecord> = {
    $push: { entries: entry },
    $set: {
      emotionTags: composition.emotionTags,
      language: input.language,
      mood: composition.mood,
      processingStatus: "ready",
      rawTranscript: input.transcript,
      recordedAt,
      refinedTranscript: diaryBodyText(sections),
      sections,
      summary: composition.summary,
      tags: composition.tags,
      title: composition.title,
      ...(input.location ? { location: input.location } : {}),
    },
    $setOnInsert: { diaryDate: input.diaryDate, favorite: false, ownerId },
  };

  try {
    const document = (await MemoryModel.findOneAndUpdate(
      { diaryDate: input.diaryDate, ownerId },
      update,
      { new: true, runValidators: true, setDefaultsOnInsert: true, upsert: true },
    ).exec()) as MemoryDocument | null;

    if (!document) {
      throw new ApiError(
        503,
        "STORAGE_UNAVAILABLE",
        "The diary entry could not be saved.",
      );
    }

    return serializeMemory(document);
  } catch (error) {
    // ==> two sessions racing to create the same day: the loser re-reads the winner's page
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    const document = await findDiaryDay(ownerId, input.diaryDate);

    if (!document) {
      throw error;
    }

    return serializeMemory(document);
  }
}

export interface DiaryDaySummary {
  diaryDate: string;
  entryCount: number;
  id: string;
  mood: Memory["mood"];
  summary: string;
  title: string;
}

/**
 * ==> the lightweight index a calendar needs: one row per written day, newest first
 * ==> only the fields a month grid renders are read back, so a long history stays cheap
 */
export async function listDiaryDays(
  ownerId: string,
  range?: { from?: string; to?: string },
): Promise<DiaryDaySummary[]> {
  await connectToDatabase();

  const filter: QueryFilter<MemoryRecord> = {
    diaryDate: { $type: "string" },
    ownerId,
  };

  if (range?.from || range?.to) {
    filter.diaryDate = {
      $type: "string",
      ...(range.from ? { $gte: range.from } : {}),
      ...(range.to ? { $lte: range.to } : {}),
    };
  }

  const documents = await MemoryModel.find(filter)
    .select("diaryDate entries mood summary title")
    .sort({ diaryDate: -1 })
    .limit(400)
    .lean()
    .exec();

  return documents.map((document) => ({
    diaryDate: String(document.diaryDate),
    entryCount: document.entries?.length ?? 1,
    id: String(document._id),
    mood: document.mood,
    summary: document.summary ?? "",
    title: document.title,
  }));
}

export interface AdjacentDiaryDays {
  next?: { diaryDate: string; id: string; title: string };
  previous?: { diaryDate: string; id: string; title: string };
}

/** ==> the pages either side of a day, so a reader can page through the diary like a notebook */
export async function findAdjacentDiaryDays(
  ownerId: string,
  diaryDate: string,
): Promise<AdjacentDiaryDays> {
  await connectToDatabase();

  const [previous, next] = await Promise.all([
    MemoryModel.findOne({ diaryDate: { $lt: diaryDate }, ownerId })
      .select("diaryDate title")
      .sort({ diaryDate: -1 })
      .lean()
      .exec(),
    MemoryModel.findOne({ diaryDate: { $gt: diaryDate }, ownerId })
      .select("diaryDate title")
      .sort({ diaryDate: 1 })
      .lean()
      .exec(),
  ]);

  return {
    next: next
      ? { diaryDate: String(next.diaryDate), id: String(next._id), title: next.title }
      : undefined,
    previous: previous
      ? {
          diaryDate: String(previous.diaryDate),
          id: String(previous._id),
          title: previous.title,
        }
      : undefined,
  };
}

export async function getMemory(ownerId: string, id: string) {
  assertMemoryId(id);
  await connectToDatabase();

  const document = await MemoryModel.findOne({ _id: id, ownerId }).exec();

  if (!document) {
    throw new ApiError(404, "MEMORY_NOT_FOUND", "Memory not found.");
  }

  return serializeMemory(document as MemoryDocument);
}

export async function createMemory(
  ownerId: string,
  input: MemoryCreateInput,
) {
  await connectToDatabase();

  const values = {
    ...input,
    ownerId,
    recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
  };
  let document: MemoryDocument | null;

  if (input.clientRequestId) {
    try {
      document = (await MemoryModel.findOneAndUpdate(
        { clientRequestId: input.clientRequestId, ownerId },
        { $setOnInsert: values },
        { new: true, runValidators: true, setDefaultsOnInsert: true, upsert: true },
      ).exec()) as MemoryDocument | null;
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }

      document = (await MemoryModel.findOne({
        clientRequestId: input.clientRequestId,
        ownerId,
      }).exec()) as MemoryDocument | null;
    }
  } else {
    document = (await MemoryModel.create(values)) as MemoryDocument;
  }

  if (!document) {
    throw new ApiError(503, "STORAGE_UNAVAILABLE", "The memory could not be saved.");
  }

  return serializeMemory(document);
}

export async function updateMemory(
  ownerId: string,
  id: string,
  input: MemoryUpdateInput,
) {
  assertMemoryId(id);
  await connectToDatabase();

  const update: UpdateQuery<MemoryRecord> = {
    $set: {
      ...input,
      ...(input.recordedAt
        ? { recordedAt: new Date(input.recordedAt) }
        : {}),
    },
  };

  const document = await MemoryModel.findOneAndUpdate(
    { _id: id, ownerId },
    update,
    { new: true, runValidators: true },
  ).exec();

  if (!document) {
    throw new ApiError(404, "MEMORY_NOT_FOUND", "Memory not found.");
  }

  return serializeMemory(document as MemoryDocument);
}

export async function deleteMemory(ownerId: string, id: string) {
  assertMemoryId(id);
  await connectToDatabase();

  const document = await MemoryModel.findOneAndDelete({
    _id: id,
    ownerId,
  }).exec();

  if (!document) {
    throw new ApiError(404, "MEMORY_NOT_FOUND", "Memory not found.");
  }
}
