import { describe, expect, it } from "vitest";

import manifest from "./manifest";

describe("pwa manifest", () => {
  it("opens inside the installed standalone app scope", () => {
    const result = manifest();

    expect(result).toEqual(
      expect.objectContaining({
        display: "standalone",
        id: "/",
        scope: "/",
        start_url: "/",
      }),
    );
    expect(result.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          purpose: "maskable",
          sizes: "512x512",
        }),
      ]),
    );
  });
});
