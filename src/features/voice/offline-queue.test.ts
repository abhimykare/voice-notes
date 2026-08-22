import { beforeEach, describe, expect, it } from "vitest";
import type { VoiceDraft } from "@/features/voice/types";
import {
  enqueueOfflineVoiceDraft,
  readOfflineVoiceQueue,
  toMemoryCreateInput,
} from "@/features/voice/offline-queue";

const draft: VoiceDraft = {
  emotionTags: ["peaceful"],
  language: "en-IN",
  mood: "calm",
  processingStatus: "ready",
  rawTranscript: "i saw the first light",
  recordedAt: "2026-08-04T04:00:00.000Z",
  summary: "A calm sunrise memory.",
  tags: ["sunrise"],
  title: "First light",
  transcript: "I saw the first light.",
};

describe("offline voice queue", () => {
  beforeEach(() => localStorage.clear());

  it("isolates drafts by account and deduplicates a retried request", () => {
    enqueueOfflineVoiceDraft("user-a", draft, "request-123");
    enqueueOfflineVoiceDraft("user-a", { ...draft, title: "Updated title" }, "request-123");

    expect(readOfflineVoiceQueue("user-a")).toHaveLength(1);
    expect(readOfflineVoiceQueue("user-a")[0]?.title).toBe("Updated title");
    expect(readOfflineVoiceQueue("user-b")).toEqual([]);
  });

  it("preserves emotional, raw, status, and recording-time data for sync", () => {
    expect(toMemoryCreateInput(draft)).toEqual(
      expect.objectContaining({
        emotionTags: ["peaceful"],
        processingStatus: "ready",
        rawTranscript: "i saw the first light",
        recordedAt: "2026-08-04T04:00:00.000Z",
        refinedTranscript: "I saw the first light.",
      }),
    );
  });
});
