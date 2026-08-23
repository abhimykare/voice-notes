import { beforeEach, describe, expect, it } from "vitest";

import {
  enqueueOfflineVoiceDraft,
  offlineVoiceQueueKey,
  readOfflineVoiceQueue,
  toDiaryEntryInput,
  writeOfflineVoiceQueue,
} from "@/features/voice/offline-queue";
import type { VoiceDraft } from "@/features/voice/types";

const draft: VoiceDraft = {
  diaryDate: "2026-08-23",
  language: "en-IN",
  recordedAt: "2026-08-23T04:00:00.000Z",
  timeLabel: "9:30 AM",
  tone: "warm",
  transcript: "I walked to the park before work and it felt calm.",
};

describe("offline voice queue", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("keeps queues separated per account scope", () => {
    enqueueOfflineVoiceDraft("user-a", draft, "request-a-00000001");
    enqueueOfflineVoiceDraft("user-b", draft, "request-b-00000001");

    expect(readOfflineVoiceQueue("user-a")).toHaveLength(1);
    expect(readOfflineVoiceQueue("user-b")).toHaveLength(1);
    expect(localStorage.getItem(offlineVoiceQueueKey("user-a"))).not.toBeNull();
  });

  it("replaces an entry that is queued again under the same request id", () => {
    enqueueOfflineVoiceDraft("user-a", draft, "request-a-00000001");
    enqueueOfflineVoiceDraft(
      "user-a",
      { ...draft, transcript: "Corrected words." },
      "request-a-00000001",
    );

    const queue = readOfflineVoiceQueue("user-a");
    expect(queue).toHaveLength(1);
    expect(queue[0].transcript).toBe("Corrected words.");
  });

  it("drops stored entries that no longer carry usable words", () => {
    writeOfflineVoiceQueue("user-a", [
      { ...draft, queueId: "keep-00000001", queuedAt: draft.recordedAt },
      {
        ...draft,
        queueId: "drop-00000001",
        queuedAt: draft.recordedAt,
        transcript: "   ",
      },
    ]);

    expect(readOfflineVoiceQueue("user-a").map((item) => item.queueId)).toEqual([
      "keep-00000001",
    ]);
  });

  it("sends the day and clock time the words were spoken, not the sync time", () => {
    expect(toDiaryEntryInput(draft)).toEqual({
      diaryDate: "2026-08-23",
      language: "en-IN",
      location: undefined,
      recordedAt: "2026-08-23T04:00:00.000Z",
      timeLabel: "9:30 AM",
      tone: "warm",
      transcript: "I walked to the park before work and it felt calm.",
    });
  });

  it("falls back to the local day when a stored draft predates diary fields", () => {
    const legacy = {
      ...draft,
      diaryDate: "",
      timeLabel: "",
    };

    const input = toDiaryEntryInput(legacy);
    expect(input.diaryDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(input.timeLabel).toMatch(/\d/);
  });
});
