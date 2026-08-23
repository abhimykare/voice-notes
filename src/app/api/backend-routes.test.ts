import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET as readDiaryDay, POST as writeDiaryEntry } from "@/app/api/diary/route";
import { GET as listMemories } from "@/app/api/memories/route";
import { memoryUpdateSchema } from "@/domain/memory-validation";

function diaryRequest(body: unknown) {
  return new Request("http://localhost/api/diary", {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
}

const validEntry = {
  diaryDate: "2026-08-23",
  timeLabel: "9:30 AM",
  transcript: "I walked to the park before work and it felt calm.",
};

describe("backend route boundaries", () => {
  beforeEach(() => {
    vi.stubEnv("MEMORAVOICE_DEMO_DATA", "true");
    vi.stubEnv("MEMORAVOICE_DEMO_MODE", "false");
    vi.stubEnv("MONGODB_URI", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("serves only curated demo memories when storage is unavailable", async () => {
    const response = await listMemories(
      new Request("http://localhost/api/memories?mood=calm"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.meta.source).toBe("demo");
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0].id).toBe("demo-morning-by-the-lake");
  });

  it("keeps diary writes behind the auth adapter", async () => {
    const response = await writeDiaryEntry(diaryRequest(validEntry));
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("AUTH_NOT_CONFIGURED");
  });

  it("keeps reading a diary day behind the auth adapter", async () => {
    const response = await readDiaryDay(
      new Request("http://localhost/api/diary?date=2026-08-23"),
    );

    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("AUTH_NOT_CONFIGURED");
  });

  it("rejects an entry without the speaker's local day and clock time", async () => {
    vi.stubEnv("MEMORAVOICE_DEMO_MODE", "true");

    const response = await writeDiaryEntry(
      diaryRequest({ transcript: validEntry.transcript }),
    );
    const body = await response.json();

    expect(response.status).toBe(422);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.map((issue: { path: string }) => issue.path)).toEqual(
      expect.arrayContaining(["diaryDate", "timeLabel"]),
    );
  });

  it("rejects a diary date that is not a real calendar day", async () => {
    vi.stubEnv("MEMORAVOICE_DEMO_MODE", "true");

    const response = await writeDiaryEntry(
      diaryRequest({ ...validEntry, diaryDate: "23-08-2026" }),
    );

    expect(response.status).toBe(422);
  });

  it("reports missing storage before spending an AI call", async () => {
    vi.stubEnv("MEMORAVOICE_DEMO_MODE", "true");

    const response = await writeDiaryEntry(diaryRequest(validEntry));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error.code).toBe("DATABASE_NOT_CONFIGURED");
  });

  it("does not add default values to partial memory updates", () => {
    expect(memoryUpdateSchema.parse({ title: "A clearer title" })).toEqual({
      title: "A clearer title",
    });
  });
});
