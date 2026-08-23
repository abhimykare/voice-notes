"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  Download,
  FileJson,
  FileText,
  Languages,
  Laptop,
  LocateFixed,
  LogOut,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  type LucideIcon,
  UserRound,
} from "lucide-react";
import { motion } from "motion/react";
import { DeviceReadinessCard } from "@/components/pwa/device-readiness-card";
import { DailyReminderCard } from "@/features/settings/components/daily-reminder-card";
import type { MemoryEntry } from "@/features/memories/types";
import {
  clearActiveOfflineScope,
  clearOfflineMemoryCache,
} from "@/features/memories/offline-memory-cache";
import {
  type ReflectionTone,
  type ThemeMode,
  useThemeStore,
} from "@/features/settings/store/theme-store";
import {
  readOfflineVoiceQueue,
  writeOfflineVoiceQueue,
} from "@/features/voice";
import { authClient } from "@/lib/auth/auth-client";

const themeOptions: readonly {
  icon: typeof Sun;
  label: string;
  value: ThemeMode;
}[] = [
  { icon: Sun, label: "Light", value: "light" },
  { icon: Moon, label: "Dark", value: "dark" },
  { icon: Laptop, label: "System", value: "system" },
];

const toneOptions: readonly { label: string; value: ReflectionTone }[] = [
  { label: "Warm & reflective", value: "warm" },
  { label: "Concise & clear", value: "concise" },
  { label: "Curious & encouraging", value: "gentle" },
  { label: "Poetic & expressive", value: "reflective" },
];

interface SettingsPanelProps {
  demo: boolean;
  memories: readonly MemoryEntry[];
  queueScope: string;
  userName: string;
}

interface ToggleRowProps {
  checked: boolean;
  description: string;
  icon: LucideIcon;
  label: string;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ checked, description, icon: Icon, label, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center gap-4 py-4">
      <span className="icon-shell size-11 shrink-0 rounded-xl">
        <Icon size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{label}</p>
        <p className="mt-0.5 text-xs leading-5 text-muted">{description}</p>
      </div>
      <button
        aria-checked={checked}
        aria-label={`${label}: ${checked ? "on" : "off"}`}
        className={`relative h-11 w-14 shrink-0 rounded-full transition-colors ${checked ? "bg-accent" : "bg-[color:var(--surface-muted)]"}`}
        onClick={() => onChange(!checked)}
        role="switch"
        type="button"
      >
        <motion.span
          animate={{ x: checked ? 26 : 5 }}
          className="absolute top-2.5 left-0 size-6 rounded-full bg-white shadow-sm"
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
        />
      </button>
    </div>
  );
}

function downloadFile(contents: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function SettingsPanel({
  demo,
  memories,
  queueScope,
  userName,
}: SettingsPanelProps) {
  const router = useRouter();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const locationEnabled = useThemeStore((state) => state.locationEnabled);
  const setLocationEnabled = useThemeStore((state) => state.setLocationEnabled);
  const language = useThemeStore((state) => state.voiceLanguage);
  const setLanguage = useThemeStore((state) => state.setVoiceLanguage);
  const tone = useThemeStore((state) => state.reflectionTone);
  const setTone = useThemeStore((state) => state.setReflectionTone);
  const [exported, setExported] = useState<"json" | "markdown">();
  const [profileName, setProfileName] = useState(userName);
  const [profileMessage, setProfileMessage] = useState<string>();
  const [savingProfile, setSavingProfile] = useState(false);
  const [privacyMessage, setPrivacyMessage] = useState<string>();
  const [signingOut, setSigningOut] = useState(false);

  const markExported = (format: "json" | "markdown") => {
    setExported(format);
    window.setTimeout(() => setExported(undefined), 2400);
  };

  const exportJson = () => {
    const queuedDrafts = readOfflineVoiceQueue(queueScope);
    const data = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        memories,
        product: "MemoraVoice AI",
        queuedDrafts,
      },
      null,
      2,
    );
    downloadFile(data, "memoravoice-export.json", "application/json");
    markExported("json");
  };

  const exportMarkdown = () => {
    const queuedDrafts = readOfflineVoiceQueue(queueScope);
    const readyMemories = memories.map(
      (memory) =>
        `## ${memory.title}\n\n- captured: ${memory.recordedAt}\n- mood: ${memory.mood}\n- place: ${memory.location}\n- tags: ${memory.tags.join(", ") || "none"}\n\n${memory.summary}\n\n> ${memory.transcript.replaceAll("\n", "\n> ")}`,
    );
    const queuedMemories = queuedDrafts.map(
      (draft) =>
        `## Waiting to be written (${draft.diaryDate} ${draft.timeLabel})\n\n- spoken: ${draft.recordedAt}\n\n> ${draft.transcript.replaceAll("\n", "\n> ")}`,
    );
    const markdown = [
      "# MemoraVoice AI export",
      `Exported ${new Date().toLocaleString()}.`,
      ...readyMemories,
      ...queuedMemories,
    ].join("\n\n");
    downloadFile(markdown, "memoravoice-export.md", "text/markdown");
    markExported("markdown");
  };

  const clearQueuedDrafts = () => {
    const count = readOfflineVoiceQueue(queueScope).length;
    writeOfflineVoiceQueue(queueScope, []);
    setPrivacyMessage(
      count > 0
        ? `${count} locally queued ${count === 1 ? "draft was" : "drafts were"} removed from this device.`
        : "There are no locally queued drafts on this device.",
    );
  };

  const clearOfflineReadingCopy = async () => {
    await clearOfflineMemoryCache(queueScope);
    setPrivacyMessage("The offline reading copy for this account was removed from this device.");
  };

  const saveProfile = async () => {
    const name = profileName.trim();
    if (!name) {
      setProfileMessage("Add a name before saving your profile.");
      return;
    }

    setSavingProfile(true);
    setProfileMessage(undefined);
    const result = await authClient.updateUser({ name });
    setSavingProfile(false);

    if (result.error) {
      setProfileMessage(result.error.message || "Your profile could not be updated.");
      return;
    }

    setProfileMessage("Your profile name was updated.");
    router.refresh();
  };

  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    clearActiveOfflineScope();
    router.push("/");
    router.refresh();
  };

  return (
    <section aria-labelledby="settings-title" className="mx-auto w-full max-w-6xl">
      <p className="text-[0.68rem] font-bold tracking-[0.16em] text-accent uppercase">Make it yours</p>
      <h1
        className="display-heading mt-2 text-3xl font-semibold text-foreground sm:text-4xl"
        id="settings-title"
      >
        Settings
      </h1>
      <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
        Shape how MemoraVoice listens, reflects, and remembers with you.
      </p>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-5">
          <section className="premium-surface rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="icon-shell size-11 rounded-xl">
                <Sun size={19} />
              </span>
              <div>
                <h2 className="text-base font-semibold">Appearance</h2>
                <p className="mt-0.5 text-xs text-muted">Your preference stays on this device.</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-surface-muted/60 p-1.5">
              {themeOptions.map(({ icon: Icon, label, value }) => (
                <button
                  aria-pressed={theme === value}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${theme === value ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-foreground"}`}
                  key={value}
                  onClick={() => setTheme(value)}
                  type="button"
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section className="premium-surface rounded-2xl px-5 py-2 sm:px-6">
            <h2 className="pt-4 text-xs font-bold tracking-[0.14em] text-muted uppercase">
              Location preference
            </h2>
            <div className="mt-1 divide-y divide-border/60">
              <ToggleRow
                checked={locationEnabled}
                description="Show the optional Add location action after a recording."
                icon={LocateFixed}
                label="Offer location on drafts"
                onChange={setLocationEnabled}
              />
            </div>
          </section>

          {demo ? null : <DailyReminderCard />}
          <DeviceReadinessCard />
        </div>

        <div className="space-y-5">
          <section className="premium-surface rounded-2xl p-5 sm:p-6">
            <h2 className="text-xs font-bold tracking-[0.14em] text-muted uppercase">
              Voice & intelligence
            </h2>
            <label className="mt-5 block">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Languages className="text-accent" size={17} />
                Voice language
              </span>
              <select
                className="mt-2 min-h-12 w-full rounded-xl border border-border bg-surface-muted/45 px-4 text-sm text-foreground outline-none transition focus:border-accent focus:ring-4 focus:ring-ring/10"
                onChange={(event) => setLanguage(event.target.value)}
                value={language}
              >
                <option value="en-IN">English (India)</option>
                <option value="en-US">English (United States)</option>
                <option value="hi-IN">हिन्दी</option>
                <option value="es-ES">Español</option>
                <option value="fr-FR">Français</option>
                <option value="de-DE">Deutsch</option>
              </select>
            </label>
            <label className="mt-5 block">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="text-accent" size={17} />
                Reflection tone
              </span>
              <select
                className="mt-2 min-h-12 w-full rounded-xl border border-border bg-surface-muted/45 px-4 text-sm text-foreground outline-none transition focus:border-accent focus:ring-4 focus:ring-ring/10"
                onChange={(event) => setTone(event.target.value as ReflectionTone)}
                value={tone}
              >
                {toneOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="premium-surface overflow-hidden rounded-2xl">
            <details className="group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 text-foreground transition hover:bg-surface-muted/55 sm:px-6 [&::-webkit-details-marker]:hidden">
                <UserRound className="text-accent" size={19} />
                <span className="flex-1 text-sm font-semibold">Account & profile</span>
                <ChevronRight className="text-muted transition group-open:rotate-90" size={18} />
              </summary>
              <div className="border-t border-border/60 px-5 py-5 sm:px-6">
                {demo ? (
                  <p className="text-sm font-semibold">{userName}</p>
                ) : (
                  <label className="block">
                    <span className="text-xs font-semibold text-muted-strong">Display name</span>
                    <input
                      className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-raised px-4 text-sm outline-none focus:border-accent"
                      maxLength={80}
                      onChange={(event) => setProfileName(event.target.value)}
                      value={profileName}
                    />
                  </label>
                )}
                <p className="mt-1 text-xs leading-5 text-muted">
                  {demo
                    ? "You are exploring a local demo. Create an account when you want a private, synced journal."
                    : "Your private journal is connected to this signed-in account."}
                </p>
                {demo ? (
                  <Link
                    className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-accent px-4 text-xs font-semibold text-accent-contrast"
                    href="/sign-up"
                  >
                    Create my private space
                  </Link>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-semibold text-accent-contrast"
                      disabled={savingProfile}
                      onClick={() => void saveProfile()}
                      type="button"
                    >
                      <Check size={15} />
                      {savingProfile ? "Saving…" : "Save profile"}
                    </button>
                    <button
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-xs font-semibold text-muted-strong"
                      disabled={signingOut}
                      onClick={() => void signOut()}
                      type="button"
                    >
                      <LogOut size={15} />
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                  </div>
                )}
                {profileMessage ? (
                  <p aria-live="polite" className="mt-3 text-xs leading-5 text-muted-strong">
                    {profileMessage}
                  </p>
                ) : null}
              </div>
            </details>

            <details className="group border-t border-border/60">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 text-foreground transition hover:bg-surface-muted/55 sm:px-6 [&::-webkit-details-marker]:hidden">
                <ShieldCheck className="text-accent" size={19} />
                <span className="flex-1 text-sm font-semibold">Privacy controls</span>
                <ChevronRight className="text-muted transition group-open:rotate-90" size={18} />
              </summary>
              <div className="border-t border-border/60 px-5 py-5 sm:px-6">
                <p className="text-xs leading-5 text-muted">
                  Microphone and location permissions stay under browser control. Offline drafts are isolated to this account on this device.
                </p>
                <button
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-xs font-semibold text-muted-strong transition hover:border-danger/35 hover:text-danger"
                  onClick={clearQueuedDrafts}
                  type="button"
                >
                  <Trash2 size={15} />
                  Clear queued drafts
                </button>
                <button
                  className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-xs font-semibold text-muted-strong transition hover:border-danger/35 hover:text-danger"
                  onClick={() => void clearOfflineReadingCopy()}
                  type="button"
                >
                  <Trash2 size={15} />
                  Clear offline reading copy
                </button>
                {privacyMessage ? (
                  <p aria-live="polite" className="mt-3 text-xs leading-5 text-muted-strong">
                    {privacyMessage}
                  </p>
                ) : null}
              </div>
            </details>

            <div className="border-t border-border/60 px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                {exported ? (
                  <Check className="text-emerald-600" size={19} />
                ) : (
                  <Download className="text-accent" size={19} />
                )}
                <div>
                  <p className="text-sm font-semibold">
                    {exported ? `${exported === "json" ? "JSON" : "Markdown"} export ready` : "Export your memories"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">Download your current and queued memories.</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border text-xs font-semibold text-muted-strong transition hover:border-accent/35 hover:text-foreground"
                  onClick={exportJson}
                  type="button"
                >
                  <FileJson size={15} />
                  JSON
                </button>
                <button
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border text-xs font-semibold text-muted-strong transition hover:border-accent/35 hover:text-foreground"
                  onClick={exportMarkdown}
                  type="button"
                >
                  <FileText size={15} />
                  Markdown
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
