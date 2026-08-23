import type { MemoryEntry } from "@/features/memories/types";

export const sampleMemories: readonly MemoryEntry[] = [
  {
    id: "morning-light",
    title: "Morning light on the balcony",
    summary:
      "A quiet start, warm coffee, and the kind of sunlight that makes an ordinary morning feel worth remembering.",
    transcript:
      "I stepped onto the balcony before the city woke up. The air was cool, my coffee was still warm, and for a few minutes everything felt completely still. I want to remember how peaceful that small moment felt.",
    mood: "calm",
    tags: ["slow morning", "gratitude"],
    location: "Home",
    recordedAt: "May 20, 2026, 8:42 AM",
    recordedAtISO: "2026-05-20T08:42:00.000Z",
  },
  {
    id: "unexpected-call",
    title: "The call I needed",
    summary:
      "An unexpected conversation with an old friend brought laughter, perspective, and a welcome sense of closeness.",
    transcript:
      "Maya called out of nowhere today. We talked as though no time had passed and laughed about the summer we got lost on the coast. I did not realize how much I missed that easy kind of friendship.",
    mood: "joyful",
    tags: ["friendship", "connection"],
    location: "Bengaluru",
    recordedAt: "May 19, 2026, 7:18 PM",
    recordedAtISO: "2026-05-19T19:18:00.000Z",
  },
  {
    id: "idea-on-the-walk",
    title: "An idea found on a walk",
    summary:
      "A long evening walk untangled a difficult problem and left behind a simple, promising idea for the week ahead.",
    transcript:
      "Halfway through the walk, the answer became obvious: make the first version smaller and let it be imperfect. I came home lighter and excited to begin again tomorrow.",
    mood: "hopeful",
    tags: ["ideas", "growth"],
    location: "Cubbon Park",
    recordedAt: "May 18, 6:05 PM",
    recordedAtISO: "2026-05-18T18:05:00.000Z",
  },
  {
    id: "dinner-table",
    title: "Stories around the dinner table",
    summary:
      "A family meal turned into a collection of funny old stories, small traditions, and details worth carrying forward.",
    transcript:
      "Dad told the train story again, but this time I noticed details I had never heard before. Everyone interrupted each other and the food went cold because we were laughing too much.",
    mood: "grateful",
    tags: ["family", "tradition"],
    location: "Mysuru",
    recordedAt: "May 16, 9:12 PM",
    recordedAtISO: "2026-05-16T21:12:00.000Z",
  },
  {
    id: "rainy-window",
    title: "Rain against the window",
    summary:
      "A rainy afternoon created space to pause, notice what has changed, and feel proud of quiet progress.",
    transcript:
      "It rained for most of the afternoon. Sitting by the window, I thought about how different life feels from this time last year. Not everything is settled, but I am finally moving in the right direction.",
    mood: "reflective",
    tags: ["rain", "reflection"],
    location: "Home",
    recordedAt: "May 14, 4:36 PM",
    recordedAtISO: "2026-05-14T16:36:00.000Z",
  },
];

export const moodStyles = {
  calm: {
    label: "Calm",
    className: "bg-[#DDF4EA] text-[#276B58]",
    orb: "#66c7aa",
  },
  joyful: {
    label: "Joyful",
    className: "bg-[#FFF0C9] text-[#8A621E]",
    orb: "#f7b955",
  },
  grateful: {
    label: "Grateful",
    className: "bg-[#FCE3E9] text-[#9A475F]",
    orb: "#ef829f",
  },
  hopeful: {
    label: "Hopeful",
    className: "bg-[#EAE2FF] text-[#6544A6]",
    orb: "#9d7be8",
  },
  reflective: {
    label: "Reflective",
    className: "bg-[#DDEBFA] text-[#35658D]",
    orb: "#6fa5d2",
  },
  nostalgic: {
    label: "Nostalgic",
    className: "bg-[#F4E4D2] text-[#875E37]",
    orb: "#d6a365",
  },
  sad: {
    label: "Tender",
    className: "bg-[#E3E8F5] text-[#536585]",
    orb: "#8197c1",
  },
  anxious: {
    label: "Uneasy",
    className: "bg-[#F6E4CF] text-[#8A6236]",
    orb: "#d99b55",
  },
  angry: {
    label: "Intense",
    className: "bg-[#F8DEDD] text-[#9B494C]",
    orb: "#df767a",
  },
  neutral: {
    label: "Neutral",
    className: "bg-[#E9E6EB] text-[#655D69]",
    orb: "#948a9b",
  },
} as const;
