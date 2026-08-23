import { describe, expect, it } from "vitest";

import { landingFaqs } from "@/features/landing/content";
import {
  breadcrumbJsonLd,
  homeJsonLd,
  publicPageMetadata,
} from "@/lib/seo";

describe("structured data", () => {
  it("describes the product with a connected graph and a matching FAQ", () => {
    const types = homeJsonLd["@graph"].map((node) => node["@type"]);

    expect(types).toEqual(["Organization", "WebSite", "WebApplication", "WebPage", "FAQPage"]);

    const faq = homeJsonLd["@graph"].find((node) => node["@type"] === "FAQPage");
    expect(faq && "mainEntity" in faq ? faq.mainEntity : []).toHaveLength(landingFaqs.length);
  });

  it("builds absolute breadcrumb items on the canonical origin", () => {
    const crumbs = breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Privacy", path: "/privacy" },
    ]);

    expect(crumbs.itemListElement[1]).toMatchObject({
      position: 2,
      item: "https://memoravoiceai.vercel.app/privacy",
    });
  });

  it("restates every Open Graph field so page metadata cannot lose the site name", () => {
    const metadata = publicPageMetadata({
      description: "Example",
      path: "/privacy",
      title: "Privacy",
    });

    expect(metadata.alternates?.canonical).toBe("/privacy");
    expect(metadata.openGraph).toMatchObject({
      siteName: "MemoraVoice AI",
      title: "Privacy | MemoraVoice AI",
      type: "website",
      url: "/privacy",
    });
  });
});
