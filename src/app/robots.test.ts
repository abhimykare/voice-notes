import { describe, expect, it } from "vitest";

import robots from "./robots";

describe("robots metadata", () => {
  it("points crawlers to the canonical sitemap and protects private areas", () => {
    const result = robots();

    expect(result.sitemap).toBe(
      "https://memoravoiceai.vercel.app/sitemap.xml",
    );
    expect(result.rules).toEqual(
      expect.objectContaining({
        userAgent: "*",
        allow: "/",
        disallow: expect.arrayContaining([
          "/api/",
          "/app",
          "/offline-memories",
          "/serwist/",
          "/~offline",
        ]),
      }),
    );
  });

  it("keeps noindex auth pages crawlable so their directives can be read", () => {
    const { rules } = robots();
    const disallow = Array.isArray(rules) ? [] : (rules.disallow ?? []);

    expect(disallow).not.toContain("/sign-in");
    expect(disallow).not.toContain("/sign-up");
    expect(disallow).not.toContain("/privacy");
  });
});
