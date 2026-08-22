export type CapabilityAccess =
  | "allowed"
  | "ask-on-use"
  | "blocked"
  | "needs-https"
  | "unsupported"
  | "unknown";

export interface DeviceReadiness {
  appMode: "browser" | "standalone";
  location: CapabilityAccess;
  microphone: CapabilityAccess;
  network: "offline" | "online";
  notifications: "not-available";
  offlineShell: "preparing" | "ready" | "unsupported";
  secureContext: boolean;
}

function isStandaloneApp() {
  const standaloneNavigator = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    standaloneNavigator.standalone === true
  );
}

async function readCapability(
  name: "geolocation" | "microphone",
  supported: boolean,
  secureContext: boolean,
): Promise<CapabilityAccess> {
  if (!supported) {
    return "unsupported";
  }

  if (!secureContext) {
    return "needs-https";
  }

  if (!navigator.permissions?.query) {
    return "unknown";
  }

  try {
    const status = await navigator.permissions.query({
      name,
    } as PermissionDescriptor);

    if (status.state === "granted") {
      return "allowed";
    }

    return status.state === "denied" ? "blocked" : "ask-on-use";
  } catch {
    return "unknown";
  }
}

async function readOfflineShell(
  secureContext: boolean,
): Promise<DeviceReadiness["offlineShell"]> {
  if (!secureContext || !("serviceWorker" in navigator)) {
    return "unsupported";
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    return navigator.serviceWorker.controller || registration?.active
      ? "ready"
      : "preparing";
  } catch {
    return "preparing";
  }
}

export async function readDeviceReadiness(): Promise<DeviceReadiness> {
  const secureContext = window.isSecureContext === true;
  const [microphone, location, offlineShell] = await Promise.all([
    readCapability(
      "microphone",
      Boolean(navigator.mediaDevices?.getUserMedia),
      secureContext,
    ),
    readCapability("geolocation", Boolean(navigator.geolocation), secureContext),
    readOfflineShell(secureContext),
  ]);

  return {
    appMode: isStandaloneApp() ? "standalone" : "browser",
    location,
    microphone,
    network: navigator.onLine ? "online" : "offline",
    notifications: "not-available",
    offlineShell,
    secureContext,
  };
}
