"use client";

import {
  CheckCircle2,
  CircleHelp,
  CloudOff,
  Download,
  LocateFixed,
  LockKeyhole,
  Mic,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Wifi,
} from "lucide-react";
import type { CapabilityAccess } from "@/lib/browser/device-readiness";
import { useDeviceReadiness } from "@/components/pwa/use-device-readiness";

const capabilityLabels: Record<
  CapabilityAccess,
  { label: string; tone: string }
> = {
  allowed: { label: "Allowed", tone: "text-emerald-700 dark:text-emerald-300" },
  "ask-on-use": { label: "Ask when used", tone: "text-accent" },
  blocked: { label: "Blocked", tone: "text-amber-700 dark:text-amber-300" },
  "needs-https": { label: "HTTPS needed", tone: "text-amber-700 dark:text-amber-300" },
  unsupported: { label: "Not supported", tone: "text-muted" },
  unknown: { label: "Check when used", tone: "text-muted-strong" },
};

interface ReadinessRowProps {
  detail: string;
  icon: typeof Mic;
  label: string;
  status: string;
  tone?: string;
}

function ReadinessRow({ detail, icon: Icon, label, status, tone }: ReadinessRowProps) {
  return (
    <div className="flex items-start gap-3 py-3.5">
      <span className="icon-shell grid size-10 shrink-0 place-items-center rounded-xl">
        <Icon size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className={`text-xs font-bold ${tone ?? "text-muted-strong"}`}>{status}</p>
        </div>
        <p className="mt-1 text-xs leading-5 text-muted">{detail}</p>
      </div>
    </div>
  );
}

export function DeviceReadinessCard() {
  const { readiness, refresh } = useDeviceReadiness();
  const microphone = capabilityLabels[readiness.microphone];
  const location = capabilityLabels[readiness.location];
  const secure = readiness.secureContext;

  return (
    <section className="premium-surface rounded-2xl p-5 sm:p-6" aria-labelledby="device-readiness-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.68rem] font-bold tracking-[0.14em] text-accent uppercase">
            PWA readiness
          </p>
          <h2 className="mt-1.5 text-base font-semibold" id="device-readiness-title">
            Device access
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            Status only. Permissions are requested when you use a feature.
          </p>
        </div>
        <button
          aria-label="Refresh device access status"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-border text-muted transition hover:border-accent/35 hover:text-foreground"
          onClick={refresh}
          type="button"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <div className="mt-4 divide-y divide-border/60">
        <ReadinessRow
          detail={
            secure
              ? "This page can safely ask for device access."
              : "Open the app from HTTPS. Phone or LAN HTTP links cannot request access."
          }
          icon={secure ? LockKeyhole : ShieldAlert}
          label="Secure connection"
          status={secure ? "Ready" : "Action needed"}
          tone={secure ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300"}
        />
        <ReadinessRow
          detail="Tap Start recording to request access. If blocked, allow it in browser or phone settings."
          icon={Mic}
          label="Microphone"
          status={microphone.label}
          tone={microphone.tone}
        />
        <ReadinessRow
          detail="Tap Add location on a draft to request access. Location remains optional."
          icon={LocateFixed}
          label="Location"
          status={location.label}
          tone={location.tone}
        />
        <ReadinessRow
          detail={
            readiness.offlineShell === "ready"
              ? "The app shell is ready to reopen without a connection."
              : "Open the installed app once while online to finish preparing it."
          }
          icon={readiness.network === "online" ? Wifi : CloudOff}
          label="Offline app"
          status={readiness.offlineShell === "ready" ? "Ready" : "Preparing"}
          tone={readiness.offlineShell === "ready" ? "text-emerald-700 dark:text-emerald-300" : "text-muted-strong"}
        />
        <ReadinessRow
          detail={
            readiness.appMode === "standalone"
              ? "You are using the installed app."
              : "Use your browser menu to add MemoraVoice to the Home Screen."
          }
          icon={readiness.appMode === "standalone" ? Smartphone : Download}
          label="App mode"
          status={readiness.appMode === "standalone" ? "Installed" : "Browser"}
        />
        <ReadinessRow
          detail="Push reminders are not enabled yet, so the app will not show surprise prompts."
          icon={readiness.notifications === "not-available" ? CircleHelp : CheckCircle2}
          label="Reminders"
          status="Not available yet"
          tone="text-muted"
        />
      </div>
    </section>
  );
}
