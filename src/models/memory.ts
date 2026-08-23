import {
  type HydratedDocument,
  type Model,
  Schema,
  model,
  models,
} from "mongoose";

import type { DiarySection, PartOfDay } from "@/domain/diary";
import { partsOfDay } from "@/domain/diary";
import type {
  MemoryLocation,
  MemoryMood,
  MemoryProcessingStatus,
} from "@/domain/memory";
import {
  memoryMoods,
  memoryProcessingStatuses,
} from "@/domain/memory";

/** ==> one spoken session that was folded into a day's page */
export interface DiaryEntryRecord {
  clientRequestId?: string;
  partOfDay: PartOfDay;
  rawTranscript: string;
  recordedAt: Date;
  timeLabel: string;
}

export interface MemoryRecord {
  audioUrl?: string;
  clientRequestId?: string;
  confidence?: number;
  createdAt: Date;
  /** ==> the speaker's local calendar day; one diary page exists per owner and date */
  diaryDate?: string;
  entries: DiaryEntryRecord[];
  sections: DiarySection[];
  emotionTags: string[];
  favorite: boolean;
  language: string;
  location?: MemoryLocation;
  mood: MemoryMood;
  ownerId: string;
  processingStatus: MemoryProcessingStatus;
  rawTranscript: string;
  recordedAt: Date;
  refinedTranscript: string;
  summary: string;
  tags: string[];
  title: string;
  updatedAt: Date;
}

export type MemoryDocument = HydratedDocument<MemoryRecord>;

const memoryLocationSchema = new Schema<MemoryLocation>(
  {
    accuracy: { max: 100_000, min: 0, type: Number },
    label: { maxlength: 160, required: true, trim: true, type: String },
    latitude: { max: 90, min: -90, type: Number },
    longitude: { max: 180, min: -180, type: Number },
  },
  { _id: false },
);

const diarySectionSchema = new Schema<DiarySection>(
  {
    body: { maxlength: 12_000, required: true, trim: true, type: String },
    partOfDay: { enum: partsOfDay, required: true, type: String },
    timeLabel: { maxlength: 20, required: true, trim: true, type: String },
  },
  { _id: false },
);

const diaryEntrySchema = new Schema<DiaryEntryRecord>(
  {
    clientRequestId: { maxlength: 100, trim: true, type: String },
    partOfDay: { enum: partsOfDay, required: true, type: String },
    rawTranscript: { maxlength: 30_000, required: true, trim: true, type: String },
    recordedAt: { required: true, type: Date },
    timeLabel: { maxlength: 20, required: true, trim: true, type: String },
  },
  { _id: false },
);

const memorySchema = new Schema<MemoryRecord>(
  {
    audioUrl: { maxlength: 2_048, trim: true, type: String },
    diaryDate: { trim: true, type: String },
    entries: { default: [], type: [diaryEntrySchema] },
    sections: { default: [], type: [diarySectionSchema] },
    clientRequestId: { maxlength: 100, trim: true, type: String },
    confidence: { max: 1, min: 0, type: Number },
    emotionTags: {
      default: [],
      type: [{ lowercase: true, maxlength: 40, trim: true, type: String }],
    },
    favorite: { default: false, index: true, type: Boolean },
    language: { default: "en-US", maxlength: 35, trim: true, type: String },
    location: { type: memoryLocationSchema },
    mood: {
      default: "neutral",
      enum: memoryMoods,
      index: true,
      type: String,
    },
    ownerId: { index: true, required: true, type: String },
    processingStatus: {
      default: "draft",
      enum: memoryProcessingStatuses,
      type: String,
    },
    rawTranscript: { default: "", maxlength: 30_000, trim: true, type: String },
    recordedAt: { default: Date.now, index: true, type: Date },
    refinedTranscript: {
      default: "",
      maxlength: 30_000,
      trim: true,
      type: String,
    },
    summary: { default: "", maxlength: 1_200, trim: true, type: String },
    tags: {
      default: [],
      type: [{ lowercase: true, maxlength: 40, trim: true, type: String }],
    },
    title: { maxlength: 140, required: true, trim: true, type: String },
  },
  {
    collection: "memories",
    timestamps: true,
    versionKey: false,
  },
);

memorySchema.index({ ownerId: 1, recordedAt: -1 });
// ==> guarantees a single diary page per owner per local day, even under concurrent saves
memorySchema.index(
  { ownerId: 1, diaryDate: 1 },
  {
    partialFilterExpression: { diaryDate: { $type: "string" } },
    unique: true,
  },
);
memorySchema.index(
  { ownerId: 1, clientRequestId: 1 },
  {
    partialFilterExpression: { clientRequestId: { $type: "string" } },
    unique: true,
  },
);
memorySchema.index({ ownerId: 1, mood: 1, recordedAt: -1 });
memorySchema.index({ ownerId: 1, tags: 1, recordedAt: -1 });

export const MemoryModel =
  (models.Memory as Model<MemoryRecord> | undefined) ??
  model<MemoryRecord>("Memory", memorySchema);
