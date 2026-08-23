import { defaultCache } from "@serwist/turbopack/worker";
import type {
  PrecacheEntry,
  RuntimeCaching,
  SerwistGlobalConfig,
} from "serwist";
import { NetworkOnly, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const privateNetworkOnly: RuntimeCaching[] = [
  {
    handler: new NetworkOnly(),
    matcher: ({ sameOrigin, url: { pathname } }) =>
      sameOrigin &&
      (pathname.startsWith("/api/") || pathname.startsWith("/app")),
    method: "GET",
  },
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
  },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [...privateNetworkOnly, ...defaultCache],
  fallbacks: {
    entries: [
      {
        url: "/~offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();

interface ReminderPayload {
  body?: string;
  title?: string;
  url?: string;
}

/** ==> shows the nightly diary nudge; a payload that fails to parse still produces a usable notification */
self.addEventListener("push", (event) => {
  let payload: ReminderPayload = {};

  try {
    payload = (event.data?.json() as ReminderPayload) ?? {};
  } catch {
    payload = { body: event.data?.text() };
  }

  const title = payload.title || "MemoraVoice AI";
  const url = payload.url || "/app";

  event.waitUntil(
    self.registration.showNotification(title, {
      badge: "/icons/icon-192.png",
      body: payload.body || "Take a minute to say how today went.",
      data: { url },
      icon: "/icons/icon-192.png",
      // ==> one tag means a second nudge replaces the first rather than stacking
      tag: "memoravoice-daily-reminder",
    }),
  );
});

/** ==> focuses an open tab when the nudge is tapped, rather than stacking new windows */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = (event.notification.data as { url?: string } | undefined)?.url ?? "/app";

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        includeUncontrolled: true,
        type: "window",
      });

      for (const client of clientList) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            await client.navigate(target).catch(() => undefined);
          }
          return;
        }
      }

      await self.clients.openWindow(target);
    })(),
  );
});
