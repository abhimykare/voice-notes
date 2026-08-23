import { describe, expect, it } from "vitest";

import { safeCallbackPath } from "@/lib/auth/callback-path";

describe("safeCallbackPath", () => {
  it("accepts same-origin root-relative paths", () => {
    expect(safeCallbackPath("/app?view=memories")).toBe("/app?view=memories");
    expect(safeCallbackPath(["/app/memories/1"])).toBe("/app/memories/1");
  });

  it("falls back for external, protocol-relative, or missing destinations", () => {
    expect(safeCallbackPath(undefined)).toBe("/app");
    expect(safeCallbackPath("https://evil.example")).toBe("/app");
    expect(safeCallbackPath("//evil.example")).toBe("/app");
    expect(safeCallbackPath("/\\evil.example")).toBe("/app");
    expect(safeCallbackPath("app")).toBe("/app");
  });
});
