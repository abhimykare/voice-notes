export const SITE_URL = "https://memoravoiceai.vercel.app";

export const memoraVoiceJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "MemoraVoice AI",
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "MemoraVoice AI",
      description:
        "An AI-powered voice diary that turns spoken moments into meaningful, lasting memories.",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#application`,
      name: "MemoraVoice AI",
      applicationCategory: "LifestyleApplication",
      applicationSubCategory: "Voice diary",
      operatingSystem: "Any",
      url: SITE_URL,
      description:
        "Capture spoken moments, shape them into thoughtful memory entries, and revisit them from any device.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
  ],
} as const;
