import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/location/reverse/route";

describe("reverse location route", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns a private place label from the configured free provider", async () => {
    const providerFetch = vi.fn().mockResolvedValue(
      Response.json({ display_name: "Cubbon Park, Bengaluru, India" }),
    );
    vi.stubGlobal("fetch", providerFetch);

    const response = await GET(
      new Request(
        "http://localhost/api/location/reverse?latitude=12.9763&longitude=77.5929",
      ),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(body.data.label).toBe("Cubbon Park, Bengaluru, India");
    expect(providerFetch).toHaveBeenCalledOnce();
  });

  it("rejects missing coordinates before contacting the provider", async () => {
    const providerFetch = vi.fn();
    vi.stubGlobal("fetch", providerFetch);

    const response = await GET(
      new Request("http://localhost/api/location/reverse"),
    );

    expect(response.status).toBe(422);
    expect(providerFetch).not.toHaveBeenCalled();
  });
});
