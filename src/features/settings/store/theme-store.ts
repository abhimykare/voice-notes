"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { siteConfig } from "@/config/site";

export type ThemeMode = "light" | "dark" | "system";
export type ReflectionTone = "gentle" | "concise" | "warm" | "reflective";

interface ThemeState {
  hasHydrated: boolean;
  locationEnabled: boolean;
  reflectionTone: ReflectionTone;
  setHasHydrated: (hasHydrated: boolean) => void;
  setLocationEnabled: (locationEnabled: boolean) => void;
  setReflectionTone: (reflectionTone: ReflectionTone) => void;
  setTheme: (theme: ThemeMode) => void;
  setVoiceLanguage: (voiceLanguage: string) => void;
  theme: ThemeMode;
  voiceLanguage: string;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      hasHydrated: false,
      locationEnabled: true,
      reflectionTone: "warm",
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setLocationEnabled: (locationEnabled) => set({ locationEnabled }),
      setReflectionTone: (reflectionTone) => set({ reflectionTone }),
      setTheme: (theme) => set({ theme }),
      setVoiceLanguage: (voiceLanguage) => set({ voiceLanguage }),
      theme: "system",
      voiceLanguage: "en-IN",
    }),
    {
      name: "memoravoice-theme",
      partialize: (state) => ({
        locationEnabled: state.locationEnabled,
        reflectionTone: state.reflectionTone,
        theme: state.theme,
        voiceLanguage: state.voiceLanguage,
      }),
      skipHydration: true,
    },
  ),
);

function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolvedTheme = theme === "system" ? (systemPrefersDark ? "dark" : "light") : theme;

  root.classList.toggle("dark", resolvedTheme === "dark");
  root.dataset.theme = resolvedTheme;
  root.style.colorScheme = resolvedTheme;
  const themeColor = siteConfig.themeColor[resolvedTheme];
  const themeColorTags = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );

  if (themeColorTags.length > 0) {
    themeColorTags.forEach((tag) => tag.setAttribute("content", themeColor));
  } else {
    const tag = document.createElement("meta");
    tag.name = "theme-color";
    tag.content = themeColor;
    document.head.append(tag);
  }
}

export function ThemeHydrator() {
  const hasHydrated = useThemeStore((state) => state.hasHydrated);
  const theme = useThemeStore((state) => state.theme);
  const setHasHydrated = useThemeStore((state) => state.setHasHydrated);

  useEffect(() => {
    void Promise.resolve(useThemeStore.persist.rehydrate()).then(() => setHasHydrated(true));
  }, [setHasHydrated]);

  useEffect(() => {
    if (!hasHydrated) {
      return;
    }

    applyTheme(theme);

    if (theme !== "system") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const syncSystemTheme = () => applyTheme("system");

    mediaQuery.addEventListener("change", syncSystemTheme);
    return () => mediaQuery.removeEventListener("change", syncSystemTheme);
  }, [hasHydrated, theme]);

  return null;
}
