import type { QueryFilter, UpdateQuery } from "mongoose";
import { isValidObjectId } from "mongoose";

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
