import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as processTranscript } from "@/app/api/ai/process/route";
import {
  GET as listMemories,
  POST as createMemory,
} from "@/app/api/memories/route";
import { memoryUpdateSchema } from "@/domain/memory-validation";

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

  it("keeps memory mutations behind the auth adapter", async () => {
    const response = await createMemory(
      new Request("http://localhost/api/memories", {
        body: JSON.stringify({
          rawTranscript: "A quiet walk helped me feel present.",
          title: "A quiet walk",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("AUTH_NOT_CONFIGURED");
  });

  it("keeps ai processing behind the auth adapter", async () => {
    const response = await processTranscript(
      new Request("http://localhost/api/ai/process", {
        body: JSON.stringify({
          transcript: "A quiet walk helped me feel present.",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("AUTH_NOT_CONFIGURED");
  });

  it("returns a clear error when gemini is not configured", async () => {
    vi.stubEnv("MEMORAVOICE_DEMO_MODE", "true");
    vi.stubEnv("GEMINI_API_KEY", "");

    const response = await processTranscript(
      new Request("http://localhost/api/ai/process", {
        body: JSON.stringify({
          transcript: "A quiet walk helped me feel present.",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error.code).toBe("GEMINI_NOT_CONFIGURED");
  });

  it("returns a clear error when memory storage is not configured", async () => {
    vi.stubEnv("MEMORAVOICE_DEMO_MODE", "true");

    const response = await createMemory(
      new Request("http://localhost/api/memories", {
        body: JSON.stringify({
          rawTranscript: "A quiet walk helped me feel present.",
          title: "A quiet walk",
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    );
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
