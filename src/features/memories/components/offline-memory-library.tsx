"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudOff, LoaderCircle, RefreshCw } from "lucide-react";
import { BrandMark } from "@/features/dashboard/components/brand-mark";
import { MemoryTimeline } from "@/features/memories/components/memory-timeline";
import {
  getActiveOfflineScope,
  readOfflineMemoryCache,
  type OfflineMemorySnapshot,
} from "@/features/memories/offline-memory-cache";

export function OfflineMemoryLibrary() {
  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState<OfflineMemorySnapshot>();

  useEffect(() => {
    const scope = getActiveOfflineScope();
    if (!scope) {
      const timer = window.setTimeout(() => setLoading(false), 0);
      return () => window.clearTimeout(timer);
    }

    let active = true;
    void readOfflineMemoryCache(scope).then((cachedSnapshot) => {
      if (active) {
        setSnapshot(cachedSnapshot);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <main className="app-canvas grid min-h-dvh place-items-center px-5 text-foreground">
        <div className="text-center">
          <LoaderCircle className="mx-auto animate-spin text-accent" size={34} />
          <h1 className="mt-5 text-2xl font-semibold">Opening your offline memories…</h1>
        </div>
      </main>
    );
  }

  if (!snapshot || snapshot.memories.length === 0) {
    return (
      <main className="app-canvas grid min-h-dvh place-items-center px-5 py-16 text-foreground">
        <section className="premium-surface w-full max-w-lg rounded-2xl p-8 text-center sm:p-12">
          <span className="icon-shell mx-auto grid size-14 rounded-2xl">
            <CloudOff size={24} />
          </span>
          <h1 className="display-heading mt-5 text-3xl font-semibold">
            No private memories are cached yet.
          </h1>
          <p className="mt-4 text-sm leading-7 text-muted">
            Reconnect and open your journal once. MemoraVoice will keep a user-scoped reading copy on this device for the next offline moment.
          </p>
          <Link
            className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-contrast"
            href="/demo"
          >
            Explore the cached demo
          </Link>
        </section>
      </main>
    );
  }

  const memories = snapshot.memories.map((memory) => ({
    ...memory,
    localOnly: true,
  }));

  return (
    <main className="app-canvas min-h-dvh px-4 py-6 text-foreground sm:px-7 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <BrandMark />
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface-raised px-4 text-xs font-semibold"
            href="/app?view=memories"
          >
            <RefreshCw size={15} />
            Reconnect journal
          </Link>
        </div>
        <div className="my-7 rounded-2xl border border-accent/20 bg-accent-soft/60 px-4 py-3 text-xs leading-5 text-muted-strong">
          Offline reading copy · last updated {new Date(snapshot.updatedAt).toLocaleString()}
        </div>
        <MemoryTimeline memories={memories} />
      </div>
    </main>
  );
}
