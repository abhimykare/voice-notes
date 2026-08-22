import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Offline | MemoraVoice AI",
  description:
    "Reconnect to access your private journal, or explore the cached MemoraVoice AI demo.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function OfflinePage() {
  return (
    <main className="app-canvas grid min-h-dvh place-items-center px-5 py-16 text-foreground sm:px-8">
      <section className="premium-surface w-full max-w-lg rounded-2xl p-8 text-center sm:p-12">
        <div
          aria-hidden="true"
          className="mx-auto flex size-16 items-center justify-center gap-1 rounded-2xl bg-accent-soft text-accent"
        >
          {[18, 32, 44, 28, 16].map((height) => (
            <span
              className="w-1.5 rounded-full bg-current"
              key={height}
              style={{ height }}
            />
          ))}
        </div>
        <p className="mt-7 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
          A quiet moment
        </p>
        <h1 className="display-heading mt-3 text-3xl font-semibold sm:text-4xl">
          Your memories are still close.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted">
          Your private journal stays protected while there is no connection.
          The cached demo remains available, and queued voice drafts will sync
          after you reconnect.
        </p>
        <Link
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-6 font-semibold text-accent-contrast transition hover:bg-accent-strong focus-visible:outline-none"
          href="/offline-memories"
        >
          Open offline memories
        </Link>
        <Link
          className="mt-3 inline-flex min-h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold text-accent hover:bg-accent-soft"
          href="/demo"
        >
          Explore the cached demo
        </Link>
      </section>
    </main>
  );
}
