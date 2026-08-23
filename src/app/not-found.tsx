import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page or memory you were looking for could not be found.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="app-canvas grid min-h-dvh place-items-center px-5 py-16 text-foreground sm:px-8">
      <section className="premium-surface w-full max-w-lg rounded-2xl p-8 text-center sm:p-12">
        <p
          aria-hidden="true"
          className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent-soft text-xl font-semibold text-accent"
        >
          404
        </p>
        <p className="mt-7 text-sm font-semibold tracking-[0.18em] text-accent uppercase">
          A quiet space
        </p>
        <h1 className="display-heading mt-3 text-3xl font-semibold sm:text-4xl">
          This page could not be found.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted">
          It may have moved, stayed private, or never been saved. Your other
          moments are still waiting for you.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-6 font-semibold text-accent-contrast transition hover:bg-accent-strong sm:w-auto"
            href="/"
          >
            Return to MemoraVoice
          </Link>
          <Link
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-border px-6 font-semibold text-foreground transition hover:bg-surface-muted sm:w-auto"
            href="/app"
          >
            Open my memories
          </Link>
        </div>
      </section>
    </main>
  );
}
