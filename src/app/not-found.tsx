import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Memory not found | MemoraVoice AI",
  description: "The memory or page you were looking for could not be found.",
};

export default function NotFound() {
  return (
    <main className="app-canvas grid min-h-dvh place-items-center px-5 py-16 text-foreground sm:px-8">
      <section className="premium-surface w-full max-w-lg rounded-2xl p-8 text-center sm:p-12">
        <div
          aria-hidden="true"
          className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent-soft text-xl font-semibold text-accent"
        >
          404
        </div>
        <p className="mt-7 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
          A quiet space
        </p>
        <h1 className="display-heading mt-3 text-3xl font-semibold sm:text-4xl">
          This memory could not be found.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted">
          It may have moved, stayed private, or never been saved. Your other
          moments are still waiting for you.
        </p>
        <Link
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-6 font-semibold text-accent-contrast transition hover:bg-accent-strong focus-visible:outline-none"
          href="/"
        >
          Return to MemoraVoice
        </Link>
      </section>
    </main>
  );
}
