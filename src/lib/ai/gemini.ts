import type { ZodType } from "zod";

import type { MemoryReflection } from "@/domain/memory";
import type {
  DiaryCompositionInput,
  DiaryEntryComposition,
} from "@/domain/diary";
import { diaryEntryCompositionSchema } from "@/domain/diary";
import { memoryReflectionSchema } from "@/domain/memory-validation";
import { ApiError, ServiceConfigurationError } from "@/lib/api/errors";

interface ReflectionInput {
  emotionTags: string[];
  mood: string;
  prompt?: string;
  refinedTranscript: string;
  summary: string;
  title: string;
}

/**
 * ==> `gemini-2.5-flash` is retired for new API keys and answers generateContent with 404,
 * ==> so the default model tracks the replacement Google names in that response
 */
const defaultModel = "gemini-3.6-flash";
/** ==> generous enough for a slow provider run, still inside the route's 60s budget */
const geminiTimeoutMs = 45_000;
const geminiEndpoint = "https://generativelanguage.googleapis.com/v1beta/models";

interface GeminiCandidate {
  content?: { parts?: { text?: string }[] };
  finishReason?: string;
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  error?: { message?: string; status?: string };
  promptFeedback?: { blockReason?: string };
}

function getApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new ServiceConfigurationError("gemini");
  }

  return apiKey;
}

function getModel() {
  return process.env.GEMINI_MODEL?.trim() || defaultModel;
}

/** ==> keeps the real provider failure in the server logs while users see a calm, actionable message */
function reportGeminiFailure(context: string, detail: string) {
  console.error(`[gemini] ${context}: ${detail}`);
}

function parseStructuredResponse<T>(text: string, schema: ZodType<T>): T {
  const normalized = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return schema.parse(JSON.parse(normalized) as unknown);
  } catch (error) {
    reportGeminiFailure(
      "invalid response",
      error instanceof Error ? error.message : String(error),
    );
    throw new ApiError(
      502,
      "AI_INVALID_RESPONSE",
      "The writing assistant returned something unexpected. Please try again.",
    );
  }
}

interface GenerateOptions {
  maxOutputTokens: number;
  prompt: string;
  systemInstruction: string;
}

async function generateStructuredResponse<T>(
  { maxOutputTokens, prompt, systemInstruction }: GenerateOptions,
  schema: ZodType<T>,
): Promise<T> {
  const apiKey = getApiKey();
  const model = getModel();
  let response: Response;

  try {
    response = await fetch(`${geminiEndpoint}/${model}:generateContent`, {
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens,
          responseMimeType: "application/json",
          temperature: 0.35,
          // ==> Gemini 3 reasons before answering; the low level keeps diary writing responsive
          thinkingConfig: { thinkingLevel: "low" },
        },
        systemInstruction: { parts: [{ text: systemInstruction }] },
      }),
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      method: "POST",
      signal: AbortSignal.timeout(geminiTimeoutMs),
    });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "TimeoutError";
    reportGeminiFailure(
      "request failed",
      error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    );
    throw new ApiError(
      504,
      isTimeout ? "AI_TIMEOUT" : "AI_PROVIDER_UNAVAILABLE",
      isTimeout
        ? "Writing your diary entry took too long. Please try again."
        : "The writing assistant could not be reached. Please try again.",
    );
  }

  const payload = (await response.json().catch(() => ({}))) as GeminiResponse;

  if (!response.ok) {
    reportGeminiFailure(
      `model ${model} returned ${response.status}`,
      payload.error?.message ?? "no error message",
    );

    // ==> the free tier allows only a small number of requests per day; say so plainly
    if (response.status === 429) {
      throw new ApiError(
        429,
        "AI_QUOTA_EXCEEDED",
        "The daily limit for the writing assistant has been reached. Your words are saved and will be written up once the limit resets.",
      );
    }

    if (response.status === 404) {
      throw new ApiError(
        502,
        "AI_MODEL_UNAVAILABLE",
        "The configured AI model is unavailable. Update GEMINI_MODEL to a current Gemini model.",
      );
    }

    throw new ApiError(
      502,
      "AI_PROVIDER_UNAVAILABLE",
      "The writing assistant is busy right now. Please try again.",
    );
  }

  const candidate = payload.candidates?.[0];
  const text = candidate?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    reportGeminiFailure(
      "empty response",
      `finishReason=${candidate?.finishReason ?? "unknown"} blockReason=${payload.promptFeedback?.blockReason ?? "none"}`,
    );
    throw new ApiError(
      502,
      "AI_EMPTY_RESPONSE",
      candidate?.finishReason === "MAX_TOKENS"
        ? "That entry was too long to write up in one go. Try splitting it into shorter recordings."
        : "The writing assistant returned nothing. Please try again.",
    );
  }

  return parseStructuredResponse(text, schema);
}

const diaryRules = [
  "You are the diary writer inside MemoraVoice AI.",
  "People speak their day out loud instead of writing it down, and you turn those spoken notes into their personal diary page.",
  "Write in the first person, in the speaker's own everyday voice, in natural past tense diary prose.",
  "Use only what the speaker actually said. Never invent events, people, places, feelings, times, or outcomes.",
  "Fix speech-to-text mistakes, filler words, and false starts, but keep the speaker's meaning, names, and concrete details exactly.",
  "Never address the speaker as 'you' and never add commentary, advice, or a diagnosis.",
  "Each spoken session becomes one dated section of that day's page.",
  "You are given the sections already written earlier today. Never rewrite or repeat them.",
  "Write only the new section for the session you are given.",
  "Mood must be one of: joyful, calm, grateful, reflective, hopeful, nostalgic, sad, anxious, angry, neutral.",
  "Return one JSON object with title, summary, mood, emotionTags, tags, and newSection.",
  "newSection is an object with partOfDay, timeLabel, and body.",
  "partOfDay must be one of: morning, afternoon, evening, night.",
  "timeLabel repeats the clock time given for that session, such as '9:30 AM'.",
  "title, summary, mood, emotionTags, and tags describe the whole day, earlier sections included.",
  "summary is one or two sentences covering the whole day so far.",
  "emotionTags and tags are lowercase arrays of at most eight and twelve short items.",
].join(" ");

/**
 * ==> writes or extends a single day's diary page
 * ==> passing the existing page makes the model merge the new session into it instead of starting over
 */
export async function composeDiaryEntry(
  input: DiaryCompositionInput,
): Promise<DiaryEntryComposition> {
  const isFirstEntry = input.existing === undefined;
  const prompt = JSON.stringify({
    date: input.diaryDate,
    existingPage: input.existing ?? null,
    language: input.language,
    newSession: {
      partOfDay: input.partOfDay,
      timeLabel: input.timeLabel,
      transcript: input.transcript,
    },
    task: isFirstEntry
      ? "Write this spoken session as the first section of this day's diary page."
      : "Write this new spoken session as another section of today's existing page, and update the title, summary, mood, and tags to cover the whole day.",
    tone: input.tone,
  });

  return generateStructuredResponse(
    {
      maxOutputTokens: 2_048,
      prompt,
      systemInstruction: diaryRules,
    },
    diaryEntryCompositionSchema,
  );
}

export async function reflectOnMemory(
  input: ReflectionInput,
): Promise<MemoryReflection> {
  const systemInstruction = [
    "You are a compassionate reflection companion inside MemoraVoice AI.",
    "Use only facts present in the diary entry and avoid medical, psychological, or legal diagnosis.",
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
    task: "Reflect on this diary entry with care.",
  });

  return generateStructuredResponse(
    { maxOutputTokens: 2_048, prompt, systemInstruction },
    memoryReflectionSchema,
  );
}
