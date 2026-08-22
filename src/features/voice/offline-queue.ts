import type { VoiceDraft } from "@/features/voice/types";

export function offlineVoiceQueueKey(scope: string) {
  return `memoravoice-offline-queue:${encodeURIComponent(scope)}`;
}

export interface QueuedVoiceDraft extends VoiceDraft {
  queueId: string;
  queuedAt: string;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isQueuedVoiceDraft(value: unknown): value is QueuedVoiceDraft {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<QueuedVoiceDraft>;
  return (
    typeof candidate.language === "string" &&
    typeof candidate.mood === "string" &&
    typeof candidate.processingStatus === "string" &&
    typeof candidate.rawTranscript === "string" &&
    typeof candidate.queuedAt === "string" &&
    typeof candidate.recordedAt === "string" &&
    typeof candidate.summary === "string" &&
    isStringArray(candidate.emotionTags) &&
    isStringArray(candidate.tags) &&
    typeof candidate.title === "string" &&
    typeof candidate.transcript === "string"
  );
}

function getStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

export function readOfflineVoiceQueue(scope: string): QueuedVoiceDraft[] {
  const storage = getStorage();

  if (!storage) {
    return [];
  }

  try {
    const parsed = JSON.parse(storage.getItem(offlineVoiceQueueKey(scope)) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isQueuedVoiceDraft).map((draft) => ({
      ...draft,
      queueId: draft.queueId || `queued-${draft.queuedAt}`,
    }));
  } catch {
    return [];
  }
}

export function writeOfflineVoiceQueue(
  scope: string,
  queue: readonly QueuedVoiceDraft[],
) {
  getStorage()?.setItem(offlineVoiceQueueKey(scope), JSON.stringify(queue));
}

export function createVoiceQueueId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `queued-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function enqueueOfflineVoiceDraft(
  scope: string,
  draft: VoiceDraft,
  queueId = createVoiceQueueId(),
): QueuedVoiceDraft {
  const queuedAt = new Date().toISOString();
  const queuedDraft: QueuedVoiceDraft = {
    ...draft,
    audioUrl: undefined,
    queueId,
    queuedAt,
  };

  const queue = readOfflineVoiceQueue(scope).filter(
    (item) => item.queueId !== queueId,
  );
  writeOfflineVoiceQueue(scope, [...queue, queuedDraft]);
  return queuedDraft;
}

export function toMemoryCreateInput(draft: VoiceDraft) {
  return {
    confidence: draft.confidence,
    emotionTags: draft.emotionTags.slice(0, 8),
    language: draft.language,
    location: draft.location,
    mood: draft.mood,
    processingStatus: draft.processingStatus,
    rawTranscript: draft.rawTranscript,
    recordedAt: draft.recordedAt,
    refinedTranscript: draft.transcript,
    summary: draft.summary,
    tags: draft.tags.slice(0, 12),
    title: draft.title,
  };
}
