import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/config/site";
import { privacyPageLastModified } from "@/features/landing/privacy-content";

/** ==> only indexable public pages are listed; app, auth, demo, and offline routes are intentionally absent */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: absoluteUrl("/"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: privacyPageLastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
