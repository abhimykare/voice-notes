"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CloudUpload } from "lucide-react";
import {
  readOfflineVoiceQueue,
  toDiaryEntryInput,
  writeOfflineVoiceQueue,
} from "@/features/voice/offline-queue";

interface OfflineQueueSyncProps {
  onSynced?: () => void;
  queueScope: string;
}

export function OfflineQueueSync({ onSynced, queueScope }: OfflineQueueSyncProps) {
  const syncingRef = useRef(false);
  const timeoutRef = useRef<number | undefined>(undefined);
  const [syncedCount, setSyncedCount] = useState(0);

  const syncQueue = useCallback(async () => {
    if (!navigator.onLine || syncingRef.current) {
      return;
    }

    const queue = readOfflineVoiceQueue(queueScope);
    if (queue.length === 0) {
      return;
    }

    syncingRef.current = true;
    const completedIds = new Set<string>();
    let completed = 0;

    for (let index = 0; index < queue.length; index += 1) {
      const item = queue[index];

      try {
        const response = await fetch("/api/diary", {
          body: JSON.stringify({
            ...toDiaryEntryInput(item),
            clientRequestId: item.queueId,
          }),
          headers: { "Content-Type": "application/json" },
          method: "POST",
        });

        if (response.ok) {
          completed += 1;
          completedIds.add(item.queueId);
        }
      } catch {
        break;
      }
    }

    const latestQueue = readOfflineVoiceQueue(queueScope);
    writeOfflineVoiceQueue(
      queueScope,
      latestQueue.filter((item) => !completedIds.has(item.queueId)),
    );
    syncingRef.current = false;

    if (completed > 0) {
      setSyncedCount(completed);
      onSynced?.();
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => setSyncedCount(0), 3000);
    }
  }, [onSynced, queueScope]);

  useEffect(() => {
    const initialSyncTimer = window.setTimeout(() => void syncQueue(), 0);
    window.addEventListener("online", syncQueue);

    return () => {
      window.clearTimeout(initialSyncTimer);
      window.removeEventListener("online", syncQueue);
      window.clearTimeout(timeoutRef.current);
    };
  }, [syncQueue]);

  if (syncedCount === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="safe-area-bottom fixed right-4 bottom-24 z-[90] flex items-center gap-2 rounded-full bg-foreground px-4 py-3 text-xs font-semibold text-background shadow-float lg:bottom-5"
      role="status"
    >
      <CloudUpload size={16} />
      {syncedCount} {syncedCount === 1 ? "entry" : "entries"} written to your diary
    </div>
  );
}
