import { moodStyles } from "@/features/memories/data";
import type { MemoryEntry, MemoryMood } from "@/features/memories/types";

const dayInMs = 24 * 60 * 60 * 1000;

function startOfLocalDay(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function recordedDate(memory: MemoryEntry) {
  if (!memory.recordedAtISO) {
    return undefined;
  }

  const date = new Date(memory.recordedAtISO);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * ==> counts consecutive calendar days (ending today or yesterday) that contain at least one memory
 * ==> a streak that ended before yesterday is reported as 0 so the number never overstates activity
 */
export function computeDayStreak(
  memories: readonly MemoryEntry[],
  now = new Date(),
) {
  const days = new Set<number>();

  for (const memory of memories) {
    const date = recordedDate(memory);
    if (date) {
      days.add(startOfLocalDay(date).getTime());
    }
  }

  if (days.size === 0) {
    return 0;
  }

  const today = startOfLocalDay(now).getTime();
  let cursor = days.has(today) ? today : today - dayInMs;

  if (!days.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= dayInMs;
  }

  return streak;
}

export interface WeeklyInsight {
  /** ==> memories per day for the last seven local days, oldest first */
  counts: number[];
  /** ==> short weekday labels aligned with `counts` */
  labels: string[];
  topMoods: MemoryMood[];
  total: number;
}

/**
 * ==> summarizes the last seven days from the memories currently loaded in the client
 * ==> used for the sidebar insight so the chart and headline always reflect real entries
 */
export function summarizeRecentWeek(
  memories: readonly MemoryEntry[],
  now = new Date(),
): WeeklyInsight {
  const today = startOfLocalDay(now).getTime();
  const windowStart = today - 6 * dayInMs;
  const counts = Array.from({ length: 7 }, () => 0);
  const moodCounts = new Map<MemoryMood, number>();
  const weekdayFormatter = new Intl.DateTimeFormat("en", { weekday: "narrow" });
  const labels = counts.map((_, index) =>
    weekdayFormatter.format(new Date(windowStart + index * dayInMs)),
  );

  for (const memory of memories) {
    const date = recordedDate(memory);
    if (!date) {
      continue;
    }

    const day = startOfLocalDay(date).getTime();
    if (day < windowStart || day > today) {
      continue;
    }

    counts[Math.round((day - windowStart) / dayInMs)] += 1;
    moodCounts.set(memory.mood, (moodCounts.get(memory.mood) ?? 0) + 1);
  }

  const highest = Math.max(0, ...moodCounts.values());
  const topMoods = [...moodCounts.entries()]
    .filter(([, count]) => count === highest && count > 0)
    .map(([mood]) => mood)
    .sort();

  return {
    counts,
    labels,
    topMoods,
    total: counts.reduce((sum, count) => sum + count, 0),
  };
}

/** ==> turns the top moods into a short, human sentence for the insight card */
export function describeWeeklyInsight(insight: WeeklyInsight) {
  if (insight.total === 0) {
    return "Record a memory this week to see how your days are feeling.";
  }

  const names = insight.topMoods.map((mood) => moodStyles[mood].label.toLowerCase());
  const moodPhrase =
    names.length === 1
      ? `${names[0]} moments`
      : `${names.slice(0, -1).join(", ")} and ${names.at(-1)} moments`;
  const countPhrase = `${insight.total} ${insight.total === 1 ? "memory" : "memories"}`;

  return `${countPhrase} in the last seven days. ${moodPhrase.charAt(0).toUpperCase()}${moodPhrase.slice(1)} showed up most often.`;
}
