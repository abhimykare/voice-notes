import type { MetadataRoute } from "next";

import { SITE_URL } from "@/config/site";

/**
 * ==> public marketing pages stay crawlable; private, auth-only, and service-worker routes are excluded
 * ==> auth and demo pages are intentionally left crawlable so their noindex directives can be read
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/app",
        "/offline-memories",
        "/serwist/",
        "/~offline",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
