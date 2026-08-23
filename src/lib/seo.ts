import type { Metadata } from "next";

import { absoluteUrl, SITE_URL, siteConfig } from "@/config/site";
import { landingFaqs } from "@/features/landing/content";

export { absoluteUrl, SITE_URL };

interface PublicPageMetadataOptions {
  description: string;
  path: string;
  /** ==> the full document title; pass `undefined` to use the site default */
  title?: string;
}

/**
 * ==> metadata for indexable public pages
 * ==> Next.js replaces nested `openGraph`/`twitter` objects instead of merging them, so every field is restated here
 */
export function publicPageMetadata({
  description,
  path,
  title,
}: PublicPageMetadataOptions): Metadata {
  const shareTitle = title ? `${title} | ${siteConfig.name}` : siteConfig.title;

  return {
    title: title ? title : { absolute: siteConfig.title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      siteName: siteConfig.name,
      url: path,
      title: shareTitle,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
    },
  };
}

const organizationId = `${SITE_URL}/#organization`;
const websiteId = `${SITE_URL}/#website`;
const applicationId = `${SITE_URL}/#application`;

const organizationJsonLd = {
  "@type": "Organization",
  "@id": organizationId,
  name: siteConfig.name,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: absoluteUrl("/icons/icon-512.png"),
    width: 512,
    height: 512,
  },
} as const;

const websiteJsonLd = {
  "@type": "WebSite",
  "@id": websiteId,
  url: SITE_URL,
  name: siteConfig.name,
  description: siteConfig.description,
  inLanguage: "en",
  publisher: { "@id": organizationId },
} as const;

const webApplicationJsonLd = {
  "@type": "WebApplication",
  "@id": applicationId,
  name: siteConfig.name,
  url: SITE_URL,
  description: siteConfig.description,
  applicationCategory: "LifestyleApplication",
  applicationSubCategory: "Voice diary",
  operatingSystem: "Any",
  browserRequirements:
    "Requires a modern browser with microphone access for voice capture.",
  inLanguage: ["en", "hi", "es", "fr", "de"],
  featureList: [
    "Live speech-to-text voice capture",
    "AI-suggested title, summary, mood, and tags",
    "Search and calendar views of memories",
    "Offline capture queue and installable progressive web app",
    "JSON and Markdown export",
  ],
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  publisher: { "@id": organizationId },
} as const;

/** ==> structured data for the public landing page, including the visible FAQ */
export const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    organizationJsonLd,
    websiteJsonLd,
    webApplicationJsonLd,
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: siteConfig.title,
      description: siteConfig.description,
      isPartOf: { "@id": websiteId },
      about: { "@id": applicationId },
      inLanguage: "en",
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: landingFaqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
} as const;

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/** ==> builds a BreadcrumbList for secondary public pages */
export function breadcrumbJsonLd(items: readonly BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  } as const;
}

/** ==> structured data for a secondary public article-style page */
export function webPageJsonLd(options: {
  dateModified: string;
  description: string;
  name: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${absoluteUrl(options.path)}#webpage`,
    url: absoluteUrl(options.path),
    name: options.name,
    description: options.description,
    dateModified: options.dateModified,
    inLanguage: "en",
    isPartOf: { "@id": websiteId },
    about: { "@id": applicationId },
    publisher: { "@id": organizationId },
  } as const;
}
