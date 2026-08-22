"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BrainCircuit,
  Check,
  CloudOff,
  Heart,
  LockKeyhole,
  Mic2,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { motion } from "motion/react";
import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { BrandMark } from "@/features/dashboard";

interface LandingPageProps {
  onGetStarted?: () => void;
  onSignIn?: () => void;
}

const steps = [
  {
    description: "Tap once and speak naturally. Pause, restart, or type whenever that feels easier.",
    icon: Mic2,
    title: "Tell it your way",
  },
  {
    description: "AI gently cleans the transcript and suggests a title, summary, mood, and useful tags.",
    icon: BrainCircuit,
    title: "Review the helpful bits",
  },
  {
    description: "Find a memory later by feeling, phrase, place, or date, even from the installed app.",
    icon: Search,
    title: "Return when you want",
  },
] as const;

const assurances = [
  { icon: LockKeyhole, label: "Private account space" },
  { icon: CloudOff, label: "Offline capture queue" },
  { icon: ShieldCheck, label: "You approve every memory" },
] as const;

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  const router = useRouter();
  const begin = onGetStarted ?? (() => router.push("/sign-up"));
  const signIn = onSignIn ?? (() => router.push("/sign-in"));

  return (
    <div className="app-canvas min-h-dvh overflow-hidden text-foreground selection:bg-accent-soft">
      <header className="relative z-40 mx-auto w-full max-w-[1320px] px-4 pt-4 sm:px-7 sm:pt-6">
        <div className="flex min-h-16 items-center justify-between gap-4 rounded-2xl border border-border bg-surface/95 px-4 shadow-sm sm:px-5">
          <BrandMark />
          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-1 text-sm font-semibold text-muted lg:flex"
          >
            <a className="min-h-11 rounded-xl px-4 py-3 transition hover:bg-surface-muted hover:text-foreground" href="#how-it-works">
              How it works
            </a>
            <a className="min-h-11 rounded-xl px-4 py-3 transition hover:bg-surface-muted hover:text-foreground" href="#privacy">
              Privacy
            </a>
            <a className="min-h-11 rounded-xl px-4 py-3 transition hover:bg-surface-muted hover:text-foreground" href="#stories">
              Stories
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              className="hidden min-h-11 whitespace-nowrap rounded-xl px-4 text-sm font-semibold text-muted-strong transition hover:bg-surface-muted sm:block"
              onClick={signIn}
              type="button"
            >
              Sign in
            </button>
            <button
              className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-foreground px-4 text-xs font-bold text-background transition hover:bg-accent hover:text-accent-contrast sm:text-sm"
              onClick={begin}
              type="button"
            >
              <span className="min-[390px]:hidden">Start</span>
              <span className="hidden min-[390px]:inline">Begin your story</span>
              <ArrowRight className="hidden sm:block" size={15} />
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-[1320px] items-center gap-9 px-5 pt-8 pb-14 sm:px-8 sm:pt-16 sm:pb-20 lg:min-h-[720px] lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-10 lg:pt-10 xl:px-12">
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          >
            <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-2 text-xs font-bold text-accent">
              <Sparkles size={14} />
              A voice diary with a little AI help
            </span>
            <h1 className="display-heading mt-5 max-w-2xl text-[2.65rem] leading-[0.98] font-semibold text-balance min-[390px]:text-[3.35rem] sm:mt-6 sm:text-[4.4rem] lg:text-[4.75rem] xl:text-[5.15rem]">
              Speak the moment. <span className="text-accent">Keep the feeling.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[0.9375rem] leading-6 text-muted sm:mt-6 sm:text-lg sm:leading-8">
              Record a thought before it disappears. MemoraVoice turns your voice into a clear, searchable memory.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
              <button
                className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-2xl bg-accent px-6 text-sm font-bold text-accent-contrast shadow-card transition hover:bg-accent-strong"
                onClick={begin}
                type="button"
              >
                <Mic2 size={18} />
                Record your first memory
                <ArrowRight size={16} />
              </button>
              <Link
                className="inline-flex min-h-14 items-center justify-center gap-2.5 rounded-2xl border border-border bg-surface px-6 text-sm font-semibold text-foreground transition hover:border-accent/35 hover:bg-surface-muted"
                href="/demo"
              >
                Explore the demo
              </Link>
            </div>
            <div className="mt-8 grid gap-2.5 sm:grid-cols-3">
              {assurances.map(({ icon: Icon, label }) => (
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-strong" key={label}>
                  <Icon className="shrink-0 text-accent-secondary" size={15} />
                  {label}
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative mx-auto h-[310px] w-full max-w-[680px] overflow-hidden rounded-[2rem] border border-[#e7d8c9] bg-[#fbf1e2] shadow-float sm:h-[470px] lg:h-[560px]"
            initial={{ opacity: 0, y: 18 }}
            transition={{ delay: 0.08, duration: 0.6, ease: "easeOut" }}
          >
            <MemoryIllustration
              className="h-full w-full object-cover object-[62%_center] sm:object-center"
              priority
            />
            <div className="absolute right-4 bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-white/70 bg-white/90 p-3.5 text-[#26232b] shadow-card sm:right-auto sm:bottom-6 sm:left-6 sm:max-w-xs sm:p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ede8ff] text-[#6656cc]">
                <BrainCircuit size={19} />
              </span>
              <div>
                <p className="text-sm font-bold">AI helps after you finish</p>
                <p className="mt-0.5 text-xs text-[#6e6872]">You always review before saving.</p>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="border-y border-border bg-surface/80">
          <div className="mx-auto grid max-w-[1120px] grid-cols-2 divide-x divide-border px-4 sm:grid-cols-4 sm:px-8">
            {[
              ["10+", "voice languages"],
              ["Offline", "capture queue"],
              ["Private", "by default"],
              ["Fast", "feeling search"],
            ].map(([value, label]) => (
              <div className="px-3 py-6 text-center" key={label}>
                <p className="display-heading text-lg font-semibold sm:text-xl">{value}</p>
                <p className="mt-1 text-[0.65rem] font-bold tracking-[0.08em] text-muted uppercase">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1200px] px-5 py-20 sm:px-8 lg:py-28" id="how-it-works">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.16em] text-accent uppercase">Three easy steps</p>
            <h2 className="display-heading mt-4 text-4xl leading-[1.05] font-semibold sm:text-5xl">
              Your voice in. A memory you can return to.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted">
              The flow stays short on purpose. Speak, review, and save.
            </p>
          </div>
          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {steps.map(({ description, icon: Icon, title }, index) => (
              <motion.article
                className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-7"
                initial={{ opacity: 0, y: 12 }}
                key={title}
                transition={{ delay: index * 0.06, duration: 0.4 }}
                viewport={{ once: true, margin: "-50px" }}
                whileInView={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center justify-between">
                  <span className="icon-shell size-12 rounded-2xl">
                    <Icon size={21} />
                  </span>
                  <span className="text-xs font-bold text-muted">0{index + 1}</span>
                </div>
                <h3 className="mt-7 text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="mx-4 overflow-hidden rounded-[2rem] border border-border bg-surface sm:mx-7 lg:mx-auto lg:max-w-[1200px]" id="privacy">
          <div className="grid lg:grid-cols-[0.9fr_1.1fr] lg:items-stretch">
            <div className="relative min-h-[300px] overflow-hidden bg-[#fbf1e2] sm:min-h-[400px] lg:min-h-[520px]">
              <MemoryIllustration className="absolute inset-0 h-full w-full object-cover" variant="keepsakes" />
            </div>
            <div className="p-6 sm:p-10 lg:p-12">
              <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-2 text-xs font-bold text-accent">
                <LockKeyhole size={14} />
                Private by design
              </span>
              <h2 className="display-heading mt-6 text-4xl leading-[1.04] font-semibold sm:text-5xl">
                Helpful technology, clear boundaries.
              </h2>
              <p className="mt-5 text-base leading-8 text-muted">
                The microphone starts only after you tap. Location is optional. AI suggestions remain editable until you decide to save.
              </p>
              <div className="mt-7 space-y-4">
                {[
                  "No surprise permission prompts",
                  "Your original recording can stay on your device",
                  "Offline drafts wait for a safe connection",
                  "Export or clear local copies whenever you want",
                ].map((item) => (
                  <div className="flex items-start gap-3 text-sm font-semibold" key={item}>
                    <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                      <Check size={14} />
                    </span>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[900px] px-6 py-20 text-center lg:py-28" id="stories">
          <Heart className="mx-auto text-accent" size={28} />
          <blockquote className="display-heading mx-auto mt-6 text-3xl leading-[1.2] font-medium sm:text-5xl">
            “It feels like leaving kind little messages for my future self.”
          </blockquote>
          <p className="mt-6 text-sm font-semibold text-muted">Mira · MemoraVoice demo journal</p>
        </section>

        <section className="mx-4 mb-4 rounded-[2rem] bg-accent px-6 py-14 text-center text-accent-contrast sm:mx-7 sm:py-16 lg:mx-auto lg:max-w-[1200px]">
          <Sparkles className="mx-auto opacity-80" size={25} />
          <h2 className="display-heading mx-auto mt-5 max-w-2xl text-4xl font-semibold sm:text-5xl">
            Give today somewhere to live.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 opacity-80">
            Your first memory can be as small as one sentence.
          </p>
          <button
            className="mt-8 inline-flex min-h-14 items-center gap-2.5 rounded-2xl bg-white px-6 text-sm font-bold text-[#27222f] transition hover:bg-[#f4f0ff]"
            onClick={begin}
            type="button"
          >
            <Mic2 size={17} />
            Start with your voice
            <ArrowRight size={16} />
          </button>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-6 py-10 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
        <BrandMark />
        <p>© 2026 MemoraVoice AI. Made for moments that matter.</p>
      </footer>
    </div>
  );
}
