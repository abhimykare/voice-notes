import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronDown,
  CloudOff,
  Download,
  LockKeyhole,
  Mic2,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Waves,
} from "lucide-react";

import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import {
  landingFacts,
  landingFaqs,
  landingFeatures,
  landingSteps,
} from "@/features/landing/content";
import { SiteFooter } from "@/features/landing/components/site-footer";
import { SiteHeader } from "@/features/landing/components/site-header";

const stepIcons = [Mic2, BrainCircuit, Search] as const;
const featureIcons = [
  Waves,
  Sparkles,
  CalendarDays,
  BrainCircuit,
  Smartphone,
  Download,
] as const;

const assurances = [
  { icon: LockKeyhole, label: "Private account space" },
  { icon: CloudOff, label: "Offline capture queue" },
  { icon: ShieldCheck, label: "You approve every memory" },
] as const;

const privacyPoints = [
  "No surprise permission prompts — the microphone starts only after you tap",
  "Your original recording stays on your device and is never uploaded",
  "Offline drafts wait on your device and sync when you reconnect",
  "Export everything, or clear local copies, whenever you want",
] as const;

/**
 * ==> the public landing page is a Server Component: all copy is in the HTML for crawlers and AI assistants
 * ==> it ships no page-specific JavaScript; the only interactivity is native (<details>, links)
 */
export function LandingPage() {
  return (
    <div className="app-canvas min-h-dvh overflow-x-clip text-foreground selection:bg-accent-soft">
      <a
        className="fixed top-3 left-3 z-[100] -translate-y-24 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-contrast transition-transform focus:translate-y-0"
        href="#main-content"
      >
        Skip to content
      </a>
      <SiteHeader />

      <main id="main-content">
        <section
          aria-labelledby="hero-title"
          className="mx-auto grid w-full max-w-[1320px] items-center gap-9 px-5 pt-8 pb-14 sm:px-8 sm:pt-16 sm:pb-20 lg:min-h-[720px] lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-10 lg:pt-10 xl:px-12"
        >
          <div className="reveal">
            <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-2 text-xs font-bold text-accent">
              <Sparkles aria-hidden="true" size={14} />
              A voice diary with a little AI help
            </p>
            <h1
              className="display-heading mt-5 max-w-2xl text-[2.65rem] leading-[0.98] font-semibold text-balance min-[390px]:text-[3.35rem] sm:mt-6 sm:text-[4.4rem] lg:text-[4.75rem] xl:text-[5.15rem]"
              id="hero-title"
            >
              Speak the moment.{" "}
              <span className="text-accent">Keep the feeling.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[0.9375rem] leading-6 text-muted sm:mt-6 sm:text-lg sm:leading-8">
              MemoraVoice AI is a private voice diary. Record a thought before it
              disappears, let AI suggest a title, summary, and mood, and find the
              memory again by feeling, place, or date — even offline.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
              <Link
                className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-2xl bg-accent px-6 text-sm font-bold whitespace-nowrap text-accent-contrast shadow-card transition hover:bg-accent-strong"
                href="/sign-up"
              >
                <Mic2 aria-hidden="true" size={18} />
                Record your first memory
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link
                className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-2xl border border-border bg-surface px-6 text-sm font-semibold whitespace-nowrap text-foreground transition hover:border-accent/35 hover:bg-surface-muted"
                href="/demo"
              >
                Explore the interactive demo
              </Link>
            </div>
            <ul className="mt-8 grid gap-2.5 sm:grid-cols-3">
              {assurances.map(({ icon: Icon, label }) => (
                <li
                  className="flex items-center gap-2 text-xs font-semibold text-muted-strong"
                  key={label}
                >
                  <Icon
                    aria-hidden="true"
                    className="shrink-0 text-accent-secondary"
                    size={15}
                  />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          <div className="reveal reveal-delay relative mx-auto h-[310px] w-full max-w-[680px] overflow-hidden rounded-[2rem] border border-[#e7d8c9] bg-[#fbf1e2] shadow-float sm:h-[470px] lg:h-[560px]">
            <MemoryIllustration
              className="h-full w-full object-cover object-[62%_center] sm:object-center"
              priority
            />
            <div className="absolute right-4 bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-white/70 bg-white/90 p-3.5 text-[#26232b] shadow-card sm:right-auto sm:bottom-6 sm:left-6 sm:max-w-xs sm:p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ede8ff] text-[#6656cc]">
                <BrainCircuit aria-hidden="true" size={19} />
              </span>
              <div>
                <p className="text-sm font-bold">AI helps after you finish</p>
                <p className="mt-0.5 text-xs text-[#6e6872]">
                  You always review before saving.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="At a glance" className="border-y border-border bg-surface/80">
          <dl className="mx-auto grid max-w-[1120px] grid-cols-2 px-4 sm:grid-cols-4 sm:px-8">
            {landingFacts.map(({ label, value }) => (
              <div
                className="flex flex-col border-border px-3 py-6 text-center odd:border-r [&:nth-child(n+3)]:border-t sm:border-l sm:odd:border-r-0 sm:first:border-l-0 sm:[&:nth-child(n+3)]:border-t-0"
                key={label}
              >
                <dt className="order-2 mt-1 text-xs font-bold tracking-[0.08em] text-muted uppercase">
                  {label}
                </dt>
                <dd className="display-heading text-lg font-semibold sm:text-xl">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="how-it-works-title"
          className="mx-auto w-full max-w-[1200px] scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28"
          id="how-it-works"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">
              How it works
            </p>
            <h2
              className="display-heading mt-4 text-4xl leading-[1.05] font-semibold sm:text-5xl"
              id="how-it-works-title"
            >
              Your voice in. A memory you can return to.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted">
              The flow stays short on purpose: speak, review, and save. Nothing is
              stored until you approve it.
            </p>
          </div>
          <ol className="mt-10 grid gap-4 lg:grid-cols-3">
            {landingSteps.map(({ description, title }, index) => {
              const Icon = stepIcons[index];

              return (
                <li
                  className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-7"
                  key={title}
                >
                  <div className="flex items-center justify-between">
                    <span className="icon-shell size-12 rounded-2xl">
                      <Icon aria-hidden="true" size={21} />
                    </span>
                    <span className="text-xs font-bold text-muted">
                      Step {index + 1}
                    </span>
                  </div>
                  <h3 className="mt-7 text-xl font-semibold">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
                </li>
              );
            })}
          </ol>
        </section>

        <section
          aria-labelledby="features-title"
          className="mx-auto w-full max-w-[1200px] scroll-mt-24 px-5 pb-20 sm:px-8 lg:pb-28"
          id="features"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">
              What you get
            </p>
            <h2
              className="display-heading mt-4 text-4xl leading-[1.05] font-semibold sm:text-5xl"
              id="features-title"
            >
              Everything a voice journal needs, nothing it doesn&apos;t.
            </h2>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {landingFeatures.map(({ description, title }, index) => {
              const Icon = featureIcons[index];

              return (
                <li
                  className="premium-surface rounded-2xl p-5 sm:p-6"
                  key={title}
                >
                  <span className="icon-shell size-11 rounded-xl">
                    <Icon aria-hidden="true" size={19} />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="privacy-title"
          className="mx-4 scroll-mt-24 overflow-hidden rounded-[2rem] border border-border bg-surface sm:mx-7 lg:mx-auto lg:max-w-[1200px]"
          id="privacy"
        >
          <div className="grid lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
            <div className="relative min-h-[300px] overflow-hidden bg-[#fbf1e2] sm:min-h-[400px] lg:min-h-[520px]">
              <MemoryIllustration
                className="absolute inset-0 h-full w-full object-cover"
                variant="keepsakes"
              />
            </div>
            <div className="p-6 sm:p-10 lg:p-12">
              <p className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-2 text-xs font-bold text-accent">
                <LockKeyhole aria-hidden="true" size={14} />
                Private by design
              </p>
              <h2
                className="display-heading mt-6 text-4xl leading-[1.04] font-semibold sm:text-5xl"
                id="privacy-title"
              >
                Helpful technology, clear boundaries.
              </h2>
              <p className="mt-5 text-base leading-8 text-muted">
                The microphone starts only after you tap. Location is optional.
                AI suggestions stay editable until you decide to save, and only the
                text of a memory is stored — never the audio.
              </p>
              <ul className="mt-7 space-y-4">
                {privacyPoints.map((item) => (
                  <li className="flex items-start gap-3 text-sm font-semibold" key={item}>
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                      <Check aria-hidden="true" size={14} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-xl px-1 text-sm font-semibold text-accent hover:underline"
                href="/privacy"
              >
                Read how MemoraVoice handles your data
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="faq-title"
          className="mx-auto w-full max-w-[900px] scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28"
          id="faq"
        >
          <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">
            Frequently asked questions
          </p>
          <h2
            className="display-heading mt-4 text-4xl leading-[1.05] font-semibold sm:text-5xl"
            id="faq-title"
          >
            Good to know before you start.
          </h2>
          <div className="mt-8 divide-y divide-border rounded-2xl border border-border bg-surface">
            {landingFaqs.map((faq) => (
              <details className="group px-5 sm:px-6" key={faq.question}>
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-semibold [&::-webkit-details-marker]:hidden">
                  <h3 className="text-base font-semibold sm:text-lg">{faq.question}</h3>
                  <ChevronDown
                    aria-hidden="true"
                    className="shrink-0 text-muted transition-transform group-open:rotate-180"
                    size={18}
                  />
                </summary>
                <p className="pb-6 text-sm leading-7 text-muted sm:text-base">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="cta-title"
          className="mx-4 mb-4 rounded-[2rem] bg-accent px-6 py-14 text-center text-accent-contrast sm:mx-7 sm:py-16 lg:mx-auto lg:max-w-[1200px]"
        >
          <Sparkles aria-hidden="true" className="mx-auto opacity-80" size={25} />
          <h2
            className="display-heading mx-auto mt-5 max-w-2xl text-4xl font-semibold sm:text-5xl"
            id="cta-title"
          >
            Give today somewhere to live.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7">
            Your first memory can be as small as one sentence. Create a free
            account or try the demo first.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              className="inline-flex min-h-14 items-center gap-2.5 rounded-2xl bg-white px-6 text-sm font-bold text-[#27222f] transition hover:bg-[#f4f0ff]"
              href="/sign-up"
            >
              <Mic2 aria-hidden="true" size={17} />
              Start with your voice
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link
              className="inline-flex min-h-14 items-center rounded-2xl border border-white/40 px-6 text-sm font-semibold text-accent-contrast transition hover:bg-white/10"
              href="/demo"
            >
              Try the demo
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
