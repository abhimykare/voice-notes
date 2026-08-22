import { describe, expect, it } from "vitest";

import sitemap from "./sitemap";

describe("sitemap metadata", () => {
  it("publishes only the canonical public landing page", () => {
    expect(sitemap()).toEqual([
      {
        url: "https://memoravoiceai.vercel.app",
        changeFrequency: "weekly",
        priority: 1,
      },
    ]);
  });
});
