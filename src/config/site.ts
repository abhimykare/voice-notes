export const siteConfig = {
  name: "MemoraVoice AI",
  shortName: "MemoraVoice",
  tagline: "Speak the moment. Keep the feeling.",
  title: "MemoraVoice AI — Private AI Voice Diary & Journal",
  description:
    "MemoraVoice AI is a private, installable voice diary. Speak a memory, get a clean transcript, title, summary, mood, and tags from AI, then find it later by feeling, place, or date.",
  url: "https://memoravoiceai.vercel.app",
  locale: "en_US",
  themeColor: {
    light: "#f7f5f1",
    dark: "#14151a",
    brand: "#6656cc",
  },
} as const;

/** ==> the canonical public origin, without a trailing slash */
export const SITE_URL: string = siteConfig.url;

/** ==> builds an absolute URL on the canonical origin from a root-relative path */
export function absoluteUrl(path = "/") {
  return new URL(path, `${SITE_URL}/`).toString();
}
