"use client";

import { BellOff, BellRing, Moon, ShieldAlert, Smartphone } from "lucide-react";
import { motion } from "motion/react";

import { Loader } from "@/components/ui/loader";
import { useDailyReminder } from "@/features/settings/hooks/use-daily-reminder";

/** ==> lets a writer turn on the 10:30 PM nudge, and explains plainly when it cannot be offered */
export function DailyReminderCard() {
  const { busy, disable, enable, message, state } = useDailyReminder();
  const isOn = state === "on";
  const canToggle = state === "on" || state === "off";

  const detail = {
    blocked:
      "Notifications are blocked for this site. Allow them in your browser or phone settings, then come back.",
    loading: "Checking whether this device can be reminded…",
    off: "Get one gentle nudge at 10:30 PM, only on days you have not written yet.",
    on: "You will be nudged at 10:30 PM on days your page is still empty.",
    unavailable:
      "Reminders are not switched on for this deployment yet.",
    unsupported:
      "This browser cannot receive reminders. On iPhone, add MemoraVoice to your Home Screen first, then open it from there.",
  }[state];

  const StatusIcon = isOn
    ? BellRing
    : state === "blocked"
      ? ShieldAlert
      : state === "unsupported"
        ? Smartphone
        : state === "loading"
          ? Moon
          : BellOff;

  return (
    <section
      aria-labelledby="daily-reminder-title"
      className="premium-surface rounded-2xl p-5 sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span className="icon-shell size-11 shrink-0 rounded-xl">
          <StatusIcon size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.68rem] font-bold tracking-[0.14em] text-accent uppercase">
            Nightly nudge
          </p>
          <h2 className="mt-1.5 text-base font-semibold" id="daily-reminder-title">
            Remind me at 10:30 PM
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-muted">{detail}</p>
        </div>

        {canToggle ? (
          <button
            aria-busy={busy}
            aria-checked={isOn}
            aria-label={`Nightly reminder: ${isOn ? "on" : "off"}`}
            className={`relative h-11 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${isOn ? "bg-accent" : "bg-[color:var(--surface-muted)]"}`}
            disabled={busy}
            onClick={() => void (isOn ? disable() : enable())}
            role="switch"
            type="button"
          >
            {busy ? (
              <Loader className="absolute inset-0 m-auto" size="sm" />
            ) : (
              <motion.span
                animate={{ x: isOn ? 26 : 5 }}
                className="absolute top-2.5 left-0 size-6 rounded-full bg-white shadow-sm"
                transition={{ type: "spring", stiffness: 500, damping: 32 }}
              />
            )}
          </button>
        ) : null}
      </div>

      {message ? (
        <p aria-live="polite" className="mt-4 text-xs leading-5 text-muted-strong">
          {message}
        </p>
      ) : null}
    </section>
  );
}
