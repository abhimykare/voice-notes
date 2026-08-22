"use client";

import { useCallback, useEffect, useState } from "react";
import {
  type DeviceReadiness,
  readDeviceReadiness,
} from "@/lib/browser/device-readiness";

const initialReadiness: DeviceReadiness = {
  appMode: "browser",
  location: "unknown",
  microphone: "unknown",
  network: "online",
  notifications: "not-available",
  offlineShell: "preparing",
  secureContext: true,
};

export function useDeviceReadiness() {
  const [readiness, setReadiness] = useState(initialReadiness);

  const refresh = useCallback(() => {
    void readDeviceReadiness().then(setReadiness).catch(() => undefined);
  }, []);

  useEffect(() => {
    refresh();
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };

    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    window.addEventListener("pageshow", refresh);

    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [refresh]);

  return { readiness, refresh };
}
