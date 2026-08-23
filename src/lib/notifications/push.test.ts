import { afterEach, describe, expect, it, vi } from "vitest";

import {
  hasPushConfiguration,
  localDate,
  localMinutes,
  readPushCredentials,
} from "@/lib/notifications/push";

describe("push configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stays disabled until both VAPID keys are present", () => {
    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "");
    vi.stubEnv("VAPID_PRIVATE_KEY", "");
    expect(hasPushConfiguration()).toBe(false);

    vi.stubEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY", "public-key");
    expect(hasPushConfiguration()).toBe(false);

    vi.stubEnv("VAPID_PRIVATE_KEY", "private-key");
    expect(hasPushConfiguration()).toBe(true);
    expect(readPushCredentials()?.subject).toMatch(/^mailto:/);
  });
});

describe("local clock helpers", () => {
  // ==> 2026-08-23T17:00:00Z is 22:30 in India and 10:00 the same morning in Los Angeles
  const instant = new Date("2026-08-23T17:00:00.000Z");

  it("reads minutes past midnight in the writer's own zone", () => {
    expect(localMinutes("Asia/Kolkata", instant)).toBe(22 * 60 + 30);
    expect(localMinutes("UTC", instant)).toBe(17 * 60);
    expect(localMinutes("America/Los_Angeles", instant)).toBe(10 * 60);
  });

  it("reads the local calendar day, which can differ from the UTC day", () => {
    expect(localDate("Asia/Kolkata", instant)).toBe("2026-08-23");
    expect(localDate("Pacific/Kiritimati", new Date("2026-08-23T20:00:00.000Z"))).toBe(
      "2026-08-24",
    );
  });

  it("returns undefined for a zone it cannot read, so a bad record is skipped", () => {
    expect(localMinutes("Not/AZone", instant)).toBeUndefined();
    expect(localDate("Not/AZone", instant)).toBeUndefined();
  });

  it("puts 10:30 PM inside the reminder window and mid-afternoon outside it", () => {
    const reminderMinutes = 22 * 60 + 30;
    const windowMinutes = 45;
    const inWindow = (zone: string) => {
      const minutes = localMinutes(zone, instant);
      return minutes !== undefined && Math.abs(minutes - reminderMinutes) <= windowMinutes;
    };

    expect(inWindow("Asia/Kolkata")).toBe(true);
    expect(inWindow("UTC")).toBe(false);
    expect(inWindow("America/Los_Angeles")).toBe(false);
  });
});
