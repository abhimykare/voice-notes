import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";

import { JsonLd } from "@/components/seo/json-ld";
import { SiteFooter, SiteHeader } from "@/features/landing";
import {
  privacyPageLastModified,
  privacySections,
} from "@/features/landing/privacy-content";
import {
  breadcrumbJsonLd,
  publicPageMetadata,
  webPageJsonLd,
} from "@/lib/seo";

const title = "Privacy & data handling";
const description =
  "How MemoraVoice AI handles your voice recordings, transcripts, and account data: what is stored, what stays on your device, and which services process parts of a memory.";

export const metadata: Metadata = publicPageMetadata({
  description,
  path: "/privacy",
  title,
});

const lastUpdated = new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(
  new Date(`${privacyPageLastModified}T00:00:00Z`),
);

export default function PrivacyPage() {
  return (
    <div className="app-canvas min-h-dvh text-foreground">
      <JsonLd
        data={webPageJsonLd({
          dateModified: privacyPageLastModified,
          description,
          name: title,
          path: "/privacy",
        })}
        id="structured-data-privacy"
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: title, path: "/privacy" },
        ])}
        id="structured-data-breadcrumbs"
      />
      <SiteHeader />
      <main className="mx-auto w-full max-w-[860px] px-5 pt-8 pb-16 sm:px-8 sm:pt-12">
        <nav aria-label="Breadcrumb" className="text-xs font-semibold text-muted">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link className="hover:text-accent" href="/">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={13} />
            </li>
            <li aria-current="page" className="text-muted-strong">
              Privacy &amp; data
            </li>
          </ol>
        </nav>
        <article>
          <header className="mt-6">
            <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">
              Private by design
            </p>
            <h1 className="display-heading mt-3 text-4xl leading-[1.04] font-semibold sm:text-5xl">
              How MemoraVoice AI handles your data
            </h1>
            <p className="mt-4 text-base leading-7 text-muted sm:text-lg">
              MemoraVoice AI is a voice diary, so it is worth being exact about
              what leaves your device, what is stored, and what you can delete.
              This page describes how the application actually behaves.
            </p>
            <p className="mt-3 text-xs font-semibold text-muted">
              Last updated{" "}
              <time dateTime={privacyPageLastModified}>{lastUpdated}</time>
            </p>
          </header>

          <nav aria-label="On this page" className="mt-8 rounded-2xl border border-border bg-surface p-5">
            <p className="text-xs font-bold tracking-[0.14em] text-muted uppercase">
              On this page
            </p>
            <ol className="mt-3 grid gap-1 text-sm font-semibold sm:grid-cols-2">
              {privacySections.map((section, index) => (
                <li key={section.id}>
                  <a
                    className="inline-flex min-h-9 items-center gap-2 rounded-lg text-muted-strong hover:text-accent"
                    href={`#${section.id}`}
                  >
                    <span className="text-xs text-muted">{index + 1}.</span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {privacySections.map((section) => (
            <section
              aria-labelledby={`${section.id}-title`}
              className="mt-10 scroll-mt-24"
              id={section.id}
              key={section.id}
            >
              <h2
                className="display-heading text-2xl font-semibold sm:text-3xl"
                id={`${section.id}-title`}
              >
                {section.title}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p className="mt-4 text-base leading-8 text-muted-strong" key={paragraph}>
                  {paragraph}
                </p>
              ))}
              {section.points ? (
                <ul className="mt-4 space-y-3">
                  {section.points.map((point) => (
                    <li
                      className="rounded-2xl border border-border bg-surface px-4 py-3 text-sm leading-7 text-muted-strong"
                      key={point}
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}

          <section className="mt-12 rounded-2xl bg-accent-soft/60 p-6 sm:p-8">
            <h2 className="display-heading text-2xl font-semibold">
              Ready to try it?
            </h2>
            <p className="mt-2 text-sm leading-7 text-muted-strong">
              Explore the demo without an account, or create a private journal in
              under a minute.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-accent-contrast hover:bg-accent-strong"
                href="/sign-up"
              >
                Create an account
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold hover:bg-surface-muted"
                href="/demo"
              >
                Open the demo
              </Link>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
