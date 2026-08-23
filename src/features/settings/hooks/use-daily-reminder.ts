"use client";

import { useCallback, useEffect, useState } from "react";

export type ReminderState =
  | "loading"
  /** ==> the deployment has no VAPID keys, so reminders cannot be offered at all */
  | "unavailable"
  /** ==> this browser cannot receive web push; on iOS the app must be installed first */
  | "unsupported"
  | "blocked"
  | "off"
  | "on";

/** ==> the nightly nudge lands at 10:30 PM in the writer's own time zone */
export const defaultReminderMinutes = 22 * 60 + 30;

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalized = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(normalized);

  return Uint8Array.from([...raw].map((character) => character.charCodeAt(0)));
}

function pushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/**
 * ==> owns the browser side of the nightly reminder: permission, push subscription, and server record
 * ==> every failure path resolves to a state the settings screen can explain in plain words
 */
export function useDailyReminder() {
  const [state, setState] = useState<ReminderState>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  const refresh = useCallback(async () => {
    if (!publicKey) {
      setState("unavailable");
      return;
    }

    if (!pushSupported()) {
      setState("unsupported");
      return;
    }

    if (Notification.permission === "denied") {
      setState("blocked");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      setState(subscription ? "on" : "off");
    } catch {
      setState("off");
    }
  }, [publicKey]);

  useEffect(() => {
    // ==> deferred so the first paint is not blocked by the permission and subscription lookups
    const timer = window.setTimeout(() => void refresh(), 0);

    return () => window.clearTimeout(timer);
  }, [refresh]);

  const enable = useCallback(async () => {
    if (!publicKey) {
      return;
    }

    setBusy(true);
    setMessage(undefined);

    try {
      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        setMessage(
          permission === "denied"
            ? "Notifications are blocked for this site. Allow them in your browser settings, then try again."
            : "Reminders stay off until notifications are allowed.",
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          applicationServerKey: urlBase64ToUint8Array(publicKey),
          userVisibleOnly: true,
        }));
      const payload = subscription.toJSON();

      const response = await fetch("/api/notifications/subscribe", {
        body: JSON.stringify({
          auth: payload.keys?.auth,
          endpoint: subscription.endpoint,
          p256dh: payload.keys?.p256dh,
          reminderMinutes: defaultReminderMinutes,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        await subscription.unsubscribe().catch(() => undefined);
        throw new Error("The reminder could not be saved. Please try again.");
      }

      setState("on");
      setMessage("You will get a nudge at 10:30 PM on days you have not written.");
    } catch (error) {
      setState("off");
      setMessage(
        error instanceof Error
          ? error.message
          : "The reminder could not be switched on.",
      );
    } finally {
      setBusy(false);
    }
  }, [publicKey]);

  const disable = useCallback(async () => {
    setBusy(true);
    setMessage(undefined);

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await fetch(
          `/api/notifications/subscribe?endpoint=${encodeURIComponent(subscription.endpoint)}`,
          { method: "DELETE" },
        ).catch(() => undefined);
        await subscription.unsubscribe().catch(() => undefined);
      }

      setState("off");
      setMessage("Nightly reminders are off.");
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, disable, enable, message, refresh, state };
}
