import { describe, expect, it } from "vitest";

import sitemap from "./sitemap";

describe("sitemap metadata", () => {
  it("publishes only the canonical public pages", () => {
    const entries = sitemap();

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://memoravoiceai.vercel.app/",
      "https://memoravoiceai.vercel.app/privacy",
    ]);
    expect(entries[0]).toMatchObject({ changeFrequency: "weekly", priority: 1 });
    expect(entries[1]).toMatchObject({
      changeFrequency: "monthly",
      lastModified: expect.any(String),
    });
  });

  it("never lists private, auth, demo, or offline routes", () => {
    const urls = sitemap().map((entry) => entry.url);

    for (const privatePath of ["/app", "/sign-in", "/sign-up", "/demo", "/offline-memories", "/~offline", "/api"]) {
      expect(urls.some((url) => url.includes(privatePath))).toBe(false);
    }
  });
});
