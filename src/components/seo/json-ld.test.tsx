import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { JsonLd, serializeJsonLd } from "./json-ld";

describe("JsonLd", () => {
  it("renders structured data in a discoverable script", () => {
    render(<JsonLd data={{ "@type": "WebSite", name: "MemoraVoice AI" }} />);

    const script = document.querySelector<HTMLScriptElement>(
      'script[type="application/ld+json"]',
    );

    expect(script).toBeInTheDocument();
    expect(script).toHaveAttribute("id", "structured-data");
    expect(script?.textContent).toContain('"name":"MemoraVoice AI"');
  });

  it("escapes characters that could break out of the script", () => {
    const serialized = serializeJsonLd({
      name: "</script><script>alert('x')</script>",
    });

    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
  });
});
