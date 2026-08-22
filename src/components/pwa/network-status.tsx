"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function NetworkStatus() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const updateStatus = () => setIsOffline(!window.navigator.onLine);

    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);

    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (!isOffline) {
    return null;
  }

  return (
    <div
      className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-100 mx-auto flex min-h-11 max-w-sm items-center justify-center gap-2 rounded-xl border border-amber-400/40 bg-amber-300 px-4 py-2 text-center text-sm font-semibold text-amber-950 shadow-lg shadow-black/10"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="shrink-0" size={16} />
      You&apos;re offline. The demo remains available and new drafts can queue locally.
    </div>
  );
}
