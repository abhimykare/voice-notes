import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ZodType } from "zod";

import type {
  MemoryReflection,
  ProcessedMemoryContent,
} from "@/domain/memory";
import {
  memoryReflectionSchema,
  processedMemoryContentSchema,
  type ProcessTranscriptInput,
} from "@/domain/memory-validation";
import { ApiError, ServiceConfigurationError } from "@/lib/api/errors";

interface ReflectionInput {
  emotionTags: string[];
  mood: string;
  prompt?: string;
  refinedTranscript: string;
  summary: string;
  title: string;
}

const geminiTimeoutMs = 25_000;

function getModel(systemInstruction: string, maxOutputTokens: number) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new ServiceConfigurationError("gemini");
  }

  const client = new GoogleGenerativeAI(apiKey);

  return client.getGenerativeModel(
    {
      generationConfig: {
        maxOutputTokens,
        responseMimeType: "application/json",
        temperature: 0.35,
      },
      model: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
      systemInstruction,
    },
    { timeout: geminiTimeoutMs },
  );
}

function parseStructuredResponse<T>(text: string, schema: ZodType<T>): T {
  const normalized = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return schema.parse(JSON.parse(normalized) as unknown);
  } catch {
    throw new ApiError(
      502,
      "AI_INVALID_RESPONSE",
      "AI processing returned an invalid response. Please try again.",
    );
  }
}

async function generateStructuredResponse<T>(
  systemInstruction: string,
  prompt: string,
  schema: ZodType<T>,
  maxOutputTokens: number,
): Promise<T> {
  try {
    const model = getModel(systemInstruction, maxOutputTokens);
    const result = await model.generateContent(prompt);
    const text = result.response.text();

    if (!text) {
      throw new ApiError(
        502,
        "AI_EMPTY_RESPONSE",
        "AI processing returned no content. Please try again.",
      );
    }

    return parseStructuredResponse(text, schema);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(
      502,
      "AI_PROVIDER_UNAVAILABLE",
      "AI processing is temporarily unavailable. Please try again.",
    );
  }
}

export async function processTranscript(
  input: ProcessTranscriptInput,
): Promise<ProcessedMemoryContent> {
  const systemInstruction = [
    "You are the writing companion inside MemoraVoice AI.",
    "Preserve the speaker's meaning, voice, names, and concrete facts.",
    "Never invent events, locations, people, diagnoses, or emotions.",
    "Return only one JSON object with title, refinedTranscript, summary, mood, emotionTags, and tags.",
    "The summary must be two to four concise, emotionally intelligent sentences.",
    "Mood must be one of: joyful, calm, grateful, reflective, hopeful, nostalgic, sad, anxious, angry, neutral.",
    "emotionTags and tags must be lowercase arrays with no more than eight and twelve items respectively.",
  ].join(" ");
  const prompt = JSON.stringify({
    language: input.language,
    task: "Clean this voice transcript and create memory metadata.",
    tone: input.tone,
    transcript: input.transcript,
  });

  return generateStructuredResponse(
    systemInstruction,
    prompt,
    processedMemoryContentSchema,
    2_048,
  );
}

export async function reflectOnMemory(
  input: ReflectionInput,
): Promise<MemoryReflection> {
  const systemInstruction = [
    "You are a compassionate reflection companion inside MemoraVoice AI.",
    "Use only facts present in the memory and avoid medical, psychological, or legal diagnosis.",
    "Offer one grounded insight and one gentle open-ended question without sounding prescriptive.",
    "Return only one JSON object with headline, insight, gentleQuestion, and themes.",
    "themes must be a lowercase array with one to eight short items.",
  ].join(" ");
  const prompt = JSON.stringify({
    emotionTags: input.emotionTags,
    memory: {
      mood: input.mood,
      refinedTranscript: input.refinedTranscript,
      summary: input.summary,
      title: input.title,
    },
    optionalFocus: input.prompt || undefined,
    task: "Reflect on this memory with care.",
  });

  return generateStructuredResponse(
    systemInstruction,
    prompt,
    memoryReflectionSchema,
    1_024,
  );
}
