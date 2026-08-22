import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemoryDetail, sampleMemories } from "@/features/memories";

export function generateStaticParams() {
  return sampleMemories.map((memory) => ({ id: memory.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/demo/memories/[id]">): Promise<Metadata> {
  const { id } = await params;
  const memory = sampleMemories.find((item) => item.id === id);

  if (!memory) {
    return { title: "Memory not found", robots: { index: false, follow: false } };
  }

  return {
    title: memory.title,
    description: memory.summary,
    robots: { index: false, follow: false },
  };
}

export default async function DemoMemoryPage({
  params,
}: PageProps<"/demo/memories/[id]">) {
  const { id } = await params;
  const memory = sampleMemories.find((item) => item.id === id);

  if (!memory) {
    notFound();
  }

  return <MemoryDetail backHref="/demo?view=memories" memory={memory} />;
}
