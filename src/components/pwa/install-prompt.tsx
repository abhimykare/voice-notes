"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const dismissedKey = "memoravoice-install-dismissed";

/**
 * ==> offers the Home Screen install once the browser says the app qualifies
 * ==> dismissing is remembered, so the invitation never becomes nagging
 */
export function InstallPrompt() {
  const [event, setEvent] = useState<InstallPromptEvent>();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onPrompt = (browserEvent: Event) => {
      browserEvent.preventDefault();

      let dismissed = false;
      try {
        dismissed = window.localStorage.getItem(dismissedKey) === "true";
      } catch {
        dismissed = false;
      }

      if (!dismissed) {
        setEvent(browserEvent as InstallPromptEvent);
        setVisible(true);
      }
    };

    const onInstalled = () => setVisible(false);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const dismiss = useCallback(() => {
    setVisible(false);
    try {
      window.localStorage.setItem(dismissedKey, "true");
    } catch {
      // ==> a browser refusing storage just means the offer can return next visit
    }
  }, []);

  const install = useCallback(async () => {
    if (!event) {
      return;
    }

    setVisible(false);
    await event.prompt();
    await event.userChoice.catch(() => undefined);
    setEvent(undefined);
  }, [event]);

  if (!visible) {
    return null;
  }

  return (
    <div
      className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-border bg-surface-raised p-3 shadow-float lg:bottom-5"
      role="region"
      aria-label="Install MemoraVoice"
    >
      <span className="icon-shell size-11 shrink-0 rounded-xl">
        <Download size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Keep MemoraVoice on your phone</p>
        <p className="mt-0.5 text-xs leading-5 text-muted">
          Install it to record and read your diary offline.
        </p>
      </div>
      <button
        className="min-h-11 shrink-0 rounded-xl bg-accent px-4 text-xs font-bold text-accent-contrast"
        onClick={() => void install()}
        type="button"
      >
        Install
      </button>
      <button
        aria-label="Not now"
        className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-muted"
        onClick={dismiss}
        type="button"
      >
        <X size={16} />
      </button>
    </div>
  );
}
