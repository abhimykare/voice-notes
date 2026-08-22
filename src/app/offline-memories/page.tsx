import type { Metadata } from "next";
import { OfflineMemoryLibrary } from "@/features/memories/components/offline-memory-library";

export const metadata: Metadata = {
  description: "Read a user-scoped local copy of your MemoraVoice memories.",
  robots: { follow: false, index: false },
  title: "Offline memories",
};

export default function OfflineMemoriesPage() {
  return <OfflineMemoryLibrary />;
}
