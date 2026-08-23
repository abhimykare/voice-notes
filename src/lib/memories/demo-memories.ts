import type { Memory, MemoryListResult } from "@/domain/memory";
import type { MemoryListQuery } from "@/domain/memory-validation";

export const demoMemories: readonly Memory[] = [
  {
    confidence: 0.94,
    createdAt: "2026-08-03T07:42:00.000Z",
    entries: [],
    sections: [],
    emotionTags: ["peaceful", "present"],
    favorite: true,
    id: "demo-morning-by-the-lake",
    language: "en-US",
    location: { label: "Lakeside trail" },
    mood: "calm",
    processingStatus: "ready",
    rawTranscript:
      "The lake was completely still this morning and I finally slowed down enough to notice it.",
    recordedAt: "2026-08-03T07:40:00.000Z",
    refinedTranscript:
      "The lake was completely still this morning, and I finally slowed down enough to notice it. The quiet felt like a small invitation to be fully present.",
    summary:
      "A quiet morning walk created space to slow down and feel present. The stillness of the lake became the detail worth remembering.",
    tags: ["morning", "nature", "mindfulness"],
    title: "Stillness by the lake",
    updatedAt: "2026-08-03T07:42:00.000Z",
  },
  {
    confidence: 0.91,
    createdAt: "2026-08-01T20:18:00.000Z",
    entries: [],
    sections: [],
    emotionTags: ["connected", "grateful"],
    favorite: false,
    id: "demo-dinner-story",
    language: "en-US",
    mood: "grateful",
    processingStatus: "ready",
    rawTranscript:
      "Dinner ran late because everyone kept telling stories and nobody wanted the evening to end.",
    recordedAt: "2026-08-01T20:15:00.000Z",
    refinedTranscript:
      "Dinner ran late because everyone kept telling stories, and nobody wanted the evening to end. It was one of those ordinary nights that quietly becomes important.",
    summary:
      "An unhurried dinner became meaningful through shared stories and connection. The memory carries a warm sense of gratitude for ordinary time together.",
    tags: ["family", "connection", "evening"],
    title: "The dinner that lingered",
    updatedAt: "2026-08-01T20:18:00.000Z",
  },
  {
    confidence: 0.89,
    createdAt: "2026-07-29T18:34:00.000Z",
    entries: [],
    sections: [],
    emotionTags: ["proud", "hopeful"],
    favorite: false,
    id: "demo-small-brave-step",
    language: "en-US",
    mood: "hopeful",
    processingStatus: "ready",
    rawTranscript:
      "I sent the proposal even though I wanted to keep changing it and now I feel lighter.",
    recordedAt: "2026-07-29T18:31:00.000Z",
    refinedTranscript:
      "I sent the proposal even though I wanted to keep changing it. Pressing send felt brave, and now I feel lighter.",
    summary:
      "Finishing and sharing the proposal marked a small but meaningful act of courage. Letting go of perfection made room for relief and hope.",
    tags: ["growth", "work", "courage"],
    title: "A small brave step",
    updatedAt: "2026-07-29T18:34:00.000Z",
  },
];

export function findDemoMemory(id: string) {
  return demoMemories.find((memory) => memory.id === id);
}

export function listDemoMemories(
  query: MemoryListQuery,
): MemoryListResult {
  const search = query.search?.toLowerCase();
  const filtered = demoMemories.filter((memory) => {
    const searchableText = [
      memory.title,
      memory.summary,
      memory.refinedTranscript,
      ...memory.tags,
    ]
      .join(" ")
      .toLowerCase();

    return (
      (query.favorite === undefined || memory.favorite === query.favorite) &&
      (!query.mood || memory.mood === query.mood) &&
      (!query.tag || memory.tags.includes(query.tag)) &&
      (!query.from || new Date(memory.recordedAt) >= new Date(query.from)) &&
      (!query.to || new Date(memory.recordedAt) <= new Date(query.to)) &&
      (!search || searchableText.includes(search))
    );
  });
  const start = (query.page - 1) * query.limit;
  const items = filtered.slice(start, start + query.limit);

  return {
    items: [...items],
    pagination: {
      hasMore: start + items.length < filtered.length,
      limit: query.limit,
      page: query.page,
      total: filtered.length,
    },
  };
}
