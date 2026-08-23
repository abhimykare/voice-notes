import { describe, expect, it } from "vitest";

import {
  computeDayStreak,
  describeWeeklyInsight,
  summarizeRecentWeek,
} from "@/features/memories/insights";
import type { MemoryEntry } from "@/features/memories/types";

const now = new Date(2026, 7, 23, 15, 0, 0);

function memory(id: string, recordedAt: Date, mood: MemoryEntry["mood"] = "calm"): MemoryEntry {
  return {
    id,
    location: "Home",
    mood,
    recordedAt: recordedAt.toISOString(),
    recordedAtISO: recordedAt.toISOString(),
    summary: "",
    tags: [],
    title: id,
    transcript: "",
  };
}

function daysAgo(days: number, hour = 9) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hour);
}

describe("computeDayStreak", () => {
  it("is zero when there are no dated memories", () => {
    expect(computeDayStreak([], now)).toBe(0);
    expect(
      computeDayStreak([{ ...memory("x", now), recordedAtISO: undefined }], now),
    ).toBe(0);
  });

  it("counts consecutive days ending today", () => {
    const memories = [memory("a", daysAgo(0)), memory("b", daysAgo(1)), memory("c", daysAgo(2))];

    expect(computeDayStreak(memories, now)).toBe(3);
  });

  it("allows the streak to end yesterday without counting today", () => {
    expect(computeDayStreak([memory("a", daysAgo(1)), memory("b", daysAgo(2))], now)).toBe(2);
  });

  it("reports zero once a day has been skipped", () => {
    expect(computeDayStreak([memory("a", daysAgo(2)), memory("b", daysAgo(3))], now)).toBe(0);
    expect(computeDayStreak([memory("a", daysAgo(0)), memory("b", daysAgo(2))], now)).toBe(1);
  });
});

describe("summarizeRecentWeek", () => {
  it("buckets memories into the last seven local days and finds the top mood", () => {
    const insight = summarizeRecentWeek(
      [
        memory("a", daysAgo(0), "hopeful"),
        memory("b", daysAgo(0), "calm"),
        memory("c", daysAgo(3), "calm"),
        memory("d", daysAgo(9), "sad"),
      ],
      now,
    );

    expect(insight.counts).toEqual([0, 0, 0, 1, 0, 0, 2]);
    expect(insight.total).toBe(3);
    expect(insight.topMoods).toEqual(["calm"]);
    expect(insight.labels).toHaveLength(7);
  });

  it("describes an empty week honestly", () => {
    expect(describeWeeklyInsight(summarizeRecentWeek([], now))).toMatch(/Record a memory/);
  });

  it("describes ties in a readable sentence", () => {
    const text = describeWeeklyInsight(
      summarizeRecentWeek([memory("a", daysAgo(1), "calm"), memory("b", daysAgo(2), "joyful")], now),
    );

    expect(text).toBe("2 memories in the last seven days. Calm and joyful moments showed up most often.");
  });
});
