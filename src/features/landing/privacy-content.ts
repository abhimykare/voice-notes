/**
 * ==> factual description of how the application handles data, derived from the implementation
 * ==> update `privacyPageLastModified` whenever the behavior described here changes
 */

export const privacyPageLastModified = "2026-08-23";

export interface PrivacySection {
  id: string;
  paragraphs: readonly string[];
  points?: readonly string[];
  title: string;
}

export const privacySections: readonly PrivacySection[] = [
  {
    id: "what-is-stored",
    title: "What MemoraVoice stores",
    paragraphs: [
      "When you save a memory in your account, MemoraVoice stores text, not audio. Each memory record contains the transcript you approved, the raw browser transcript, the title, summary, mood, emotion tags and topic tags, the recording language, the time you recorded it, and an optional place label with rounded coordinates if you chose to add a location.",
      "Your account record holds the name you entered, your email address, and the sign-in session data needed to keep you signed in. Memories are scoped to your account and are never mixed with other users' data.",
    ],
  },
  {
    id: "audio",
    title: "Your voice recording stays on your device",
    paragraphs: [
      "While you record, the audio is captured and held in your browser so you can replay it during review. It is not uploaded to MemoraVoice servers and is discarded when you close or reset the capture screen. Saved memories are read aloud later using your device's built-in speech synthesis, not the original recording.",
    ],
  },
  {
    id: "third-parties",
    title: "Services that process parts of your data",
    paragraphs: [
      "MemoraVoice relies on a small number of external services, each only for the specific step described below.",
    ],
    points: [
      "Google Gemini receives the text of a transcript when you are online and stop a recording, when you tap \"Polish title & summary\", or when you ask for a reflection. It returns suggested text that you can edit before saving. Audio is never sent.",
      "OpenStreetMap Nominatim receives rounded coordinates only when you tap \"Add location\" on a draft, and returns a human-readable place label. Place labels are © OpenStreetMap contributors.",
      "Your browser's speech recognition converts your speech into the live transcript. Depending on the browser, this may happen on the device or through the browser vendor's own service, under that vendor's policies.",
      "MongoDB hosts the database where memories and account records are kept.",
      "If the operator has enabled email sign-in links, Resend delivers that one-time link to the email address you enter.",
    ],
  },
  {
    id: "on-device",
    title: "What stays in your browser",
    paragraphs: [
      "To work offline, MemoraVoice keeps some data on the device you are using: a session cookie so you stay signed in, your appearance, language, and location preferences, a queue of drafts you saved while offline, and an account-scoped reading copy of memories you have already loaded. Signing out detaches that reading copy, and Settings → Privacy controls let you delete queued drafts and the offline copy at any time.",
    ],
  },
  {
    id: "control",
    title: "Editing, exporting, and deleting",
    paragraphs: [
      "You can edit the title, summary, and transcript of any saved memory, delete a memory permanently, and export all of your memories and queued drafts as JSON or Markdown from Settings. Deleting a memory removes it from the database; it is not kept in a trash folder.",
    ],
  },
  {
    id: "permissions",
    title: "Permissions are asked for only when you use a feature",
    paragraphs: [
      "The microphone prompt appears only after you tap the record button, and the location prompt only after you tap \"Add location\". You can record by typing instead, and memories can always be saved without a place. Settings shows the current status of each permission without triggering a prompt.",
    ],
  },
] as const;
