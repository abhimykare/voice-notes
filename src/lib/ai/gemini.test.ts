import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { composeDiaryEntry } from "@/lib/ai/gemini";
import { ApiError } from "@/lib/api/errors";

const entry = {
  diaryDate: "2026-08-23",
  language: "en-IN",
  partOfDay: "morning" as const,
  timeLabel: "9:30 AM",
  tone: "warm",
  transcript: "I walked to the park before work and it felt calm.",
};

function geminiResponse(body: unknown, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json" },
      status,
    }),
  );
}

function textResponse(text: string) {
  return geminiResponse({
    candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }],
  });
}

describe("composeDiaryEntry", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("GEMINI_MODEL", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reports a missing api key instead of calling the provider", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(composeDiaryEntry(entry)).rejects.toMatchObject({
      code: "GEMINI_NOT_CONFIGURED",
      status: 503,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks a current model and keeps reasoning short enough to stay responsive", async () => {
    const fetchMock = vi.fn(() =>
      textResponse(
        JSON.stringify({
          emotionTags: ["calm"],
          mood: "calm",
          newSection: { body: "I walked to the park before work.", partOfDay: "morning", timeLabel: "9:30 AM" },
          summary: "A calm start to the day.",
          tags: ["park"],
          title: "A calm walk before work",
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const page = await composeDiaryEntry(entry);

    expect(page.newSection.body).toContain("park");
    expect(page.title).toBe("A calm walk before work");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    // ==> gemini-2.5-flash answers generateContent with 404 for new keys
    expect(url).toContain("gemini-3.6-flash");
    expect(url).not.toContain("gemini-2.5");
    const body = JSON.parse(String(init.body));
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "low" });
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("passes the existing page through so a later entry is merged, not restarted", async () => {
    const fetchMock = vi.fn(() =>
      textResponse(
        JSON.stringify({
          emotionTags: [],
          mood: "calm",
          newSection: { body: "Dinner with friends.", partOfDay: "evening", timeLabel: "8:00 PM" },
          summary: "A full day.",
          tags: [],
          title: "A full day",
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const existing = {
      emotionTags: [],
      mood: "calm" as const,
      sections: [
        { body: "Morning walk.", partOfDay: "morning" as const, timeLabel: "9:30 AM" },
      ],
      summary: "A calm start.",
      tags: [],
      title: "A calm walk",
    };
    const page = await composeDiaryEntry({ ...entry, existing, timeLabel: "8:00 PM" });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    const prompt = JSON.parse(body.contents[0].parts[0].text);
    expect(prompt.existingPage.sections).toHaveLength(1);
    expect(prompt.task).toMatch(/existing page/i);
    expect(page.newSection.partOfDay).toBe("evening");
  });

  it("explains a retired model instead of a generic failure", async () => {
    vi.stubEnv("GEMINI_MODEL", "gemini-2.5-flash");
    vi.stubGlobal("fetch", vi.fn(() =>
      geminiResponse(
        { error: { message: "This model is no longer available to new users." } },
        404,
      ),
    ));

    await expect(composeDiaryEntry(entry)).rejects.toMatchObject({
      code: "AI_MODEL_UNAVAILABLE",
    });
  });

  it("names a spent daily quota instead of a vague provider failure", async () => {
    vi.stubGlobal("fetch", vi.fn(() =>
      geminiResponse(
        { error: { message: "You exceeded your current quota" } },
        429,
      ),
    ));

    await expect(composeDiaryEntry(entry)).rejects.toMatchObject({
      code: "AI_QUOTA_EXCEEDED",
      status: 429,
    });
  });

  it("reports a truncated answer as its own problem", async () => {
    vi.stubGlobal("fetch", vi.fn(() =>
      geminiResponse({ candidates: [{ finishReason: "MAX_TOKENS" }] }),
    ));

    const failure = await composeDiaryEntry(entry).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).code).toBe("AI_EMPTY_RESPONSE");
  });

  it("accepts a fenced json answer", async () => {
    vi.stubGlobal("fetch", vi.fn(() =>
      textResponse(
        '```json\n{"title":"A day","summary":"","mood":"calm","emotionTags":[],"tags":[],"newSection":{"body":"Text.","partOfDay":"night","timeLabel":"10:00 PM"}}\n```',
      ),
    ));

    await expect(composeDiaryEntry(entry)).resolves.toMatchObject({ title: "A day" });
  });
});
