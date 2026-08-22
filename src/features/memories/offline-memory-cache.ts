import type { MemoryEntry } from "@/features/memories/types";

const databaseName = "memoravoice-offline-v1";
const storeName = "memory-snapshots";
const activeScopeKey = "memoravoice-active-offline-scope";

export interface OfflineMemorySnapshot {
  memories: MemoryEntry[];
  scope: string;
  updatedAt: string;
}

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: "scope" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function setActiveOfflineScope(scope: string) {
  localStorage.setItem(activeScopeKey, scope);
}

export function getActiveOfflineScope() {
  return localStorage.getItem(activeScopeKey) || undefined;
}

export function clearActiveOfflineScope() {
  localStorage.removeItem(activeScopeKey);
}

export async function readOfflineMemoryCache(
  scope: string,
): Promise<OfflineMemorySnapshot | undefined> {
  if (typeof indexedDB === "undefined") {
    return undefined;
  }

  try {
    const database = await openDatabase();
    const snapshot = await new Promise<OfflineMemorySnapshot | undefined>(
      (resolve, reject) => {
        const transaction = database.transaction(storeName, "readonly");
        const request = transaction.objectStore(storeName).get(scope);
        request.onsuccess = () =>
          resolve(request.result as OfflineMemorySnapshot | undefined);
        request.onerror = () => reject(request.error);
      },
    );
    database.close();
    return snapshot;
  } catch {
    return undefined;
  }
}

export async function writeOfflineMemoryCache(
  scope: string,
  memories: readonly MemoryEntry[],
) {
  if (typeof indexedDB === "undefined") {
    return;
  }

  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).put({
        memories: [...memories],
        scope,
        updatedAt: new Date().toISOString(),
      } satisfies OfflineMemorySnapshot);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  } catch {
    return;
  }
}

export async function clearOfflineMemoryCache(scope: string) {
  if (typeof indexedDB === "undefined") {
    return;
  }

  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(storeName, "readwrite");
      transaction.objectStore(storeName).delete(scope);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  } catch {
    return;
  }
}
