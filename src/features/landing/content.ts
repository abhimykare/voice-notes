/**
 * ==> single source of truth for public landing copy
 * ==> the visible FAQ and the FAQPage structured data both read from here so they never drift apart
 */

export interface LandingFaq {
  answer: string;
  question: string;
}

export const landingFaqs: readonly LandingFaq[] = [
  {
    question: "What is MemoraVoice AI?",
    answer:
      "MemoraVoice AI is a private voice diary that runs in your browser and can be installed like an app. You speak a memory, your browser transcribes it live, and when you are online Google Gemini tidies the transcript and suggests a title, summary, mood, and tags. You review and edit everything before it is saved.",
  },
  {
    question: "Is my voice recording uploaded anywhere?",
    answer:
      "No. The audio stays in your browser so you can replay it while reviewing a draft. Only text is saved to your account: the transcript, title, summary, mood, tags, and an optional place label. Saved memories are read back with your device's speech synthesis rather than the original recording.",
  },
  {
    question: "Does MemoraVoice work offline?",
    answer:
      "Partly. The installed app opens without a connection, the demo is cached, and memories you save while offline wait in a local queue and sync automatically when you are back online. AI refinement needs a connection, so offline drafts get a simple local title and summary that you can edit later.",
  },
  {
    question: "Which languages can I record in?",
    answer:
      "The recorder offers English (India), English (US), Hindi, Spanish, French, and German for live transcription. Live transcription uses your browser's built-in speech recognition, so quality depends on the browser and device.",
  },
  {
    question: "Do I need an account?",
    answer:
      "You can explore the interactive demo without one. Creating an account with an email address and password gives you a private journal that syncs across your devices. There are no paid tiers or in-app purchases.",
  },
  {
    question: "Can I export or delete my memories?",
    answer:
      "Yes. Export your memories as JSON or Markdown from Settings, edit or delete any memory, and clear the offline copies and queued drafts stored on a device whenever you want.",
  },
] as const;

export const landingFacts = [
  { label: "recording languages", value: "6" },
  { label: "capture queue", value: "Offline" },
  { label: "by default", value: "Private" },
  { label: "JSON or Markdown", value: "Export" },
] as const;

export const landingSteps = [
  {
    description:
      "Tap once and speak naturally. Your words appear as you talk, and you can pause, restart, or type instead whenever that feels easier.",
    title: "Tell it your way",
  },
  {
    description:
      "When you stop, AI cleans the transcript and suggests a title, summary, mood, and tags. Every field stays editable until you choose to save.",
    title: "Review the helpful bits",
  },
  {
    description:
      "Search by feeling, phrase, or place, browse a calendar of your days, or ask for a gentle reflection on a single memory.",
    title: "Return when you want",
  },
] as const;

export const landingFeatures = [
  {
    description: "See your words appear while you speak, with a live waveform and a clear timer.",
    title: "Live transcript",
  },
  {
    description: "Gemini proposes a title, short summary, mood, and tags that you approve or rewrite.",
    title: "AI title, summary & mood",
  },
  {
    description: "Filter by mood, search by phrase or place, or open a month view to see where memories cluster.",
    title: "Search & calendar",
  },
  {
    description: "Ask for one grounded insight and one open question about any memory, spoken aloud if you like.",
    title: "Gentle reflections",
  },
  {
    description: "Install it on your phone or desktop, open it offline, and let queued drafts sync later.",
    title: "Installable & offline",
  },
  {
    description: "Download everything as JSON or Markdown, and clear local copies from a device in one tap.",
    title: "Your data, portable",
  },
] as const;
