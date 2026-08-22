import { describe, expect, it } from "vitest";

import robots from "./robots";

describe("robots metadata", () => {
  it("points crawlers to the canonical sitemap and protects private areas", () => {
    const result = robots();

    expect(result.host).toBe("https://memoravoiceai.vercel.app");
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
});
