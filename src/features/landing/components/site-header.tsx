import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { BrandMark } from "@/features/dashboard/components/brand-mark";

const navigation = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/privacy", label: "Privacy" },
  { href: "/#faq", label: "FAQ" },
] as const;

/** ==> shared header for public pages; renders on the server with plain links so it needs no JavaScript */
export function SiteHeader() {
  return (
    <header className="relative z-40 mx-auto w-full max-w-[1320px] px-3 pt-3 sm:px-7 sm:pt-6">
      <div className="flex min-h-16 items-center justify-between gap-2 rounded-2xl border border-border bg-surface/95 px-3 shadow-sm sm:gap-4 sm:px-5">
        <Link aria-label="MemoraVoice AI home" className="rounded-xl" href="/">
          <BrandMark />
        </Link>
        <nav
          aria-label="Site"
          className="hidden items-center gap-1 text-sm font-semibold text-muted lg:flex"
        >
          {navigation.map((item) => (
            <Link
              className="min-h-11 rounded-xl px-4 py-3 transition hover:bg-surface-muted hover:text-foreground"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link
            className="hidden min-h-11 items-center whitespace-nowrap rounded-xl px-3 text-sm font-semibold text-muted-strong transition hover:bg-surface-muted min-[360px]:inline-flex sm:px-4"
            href="/sign-in"
          >
            Sign in
          </Link>
          <Link
            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-foreground px-3.5 text-xs font-bold text-background transition hover:bg-accent hover:text-accent-contrast sm:px-4 sm:text-sm"
            href="/sign-up"
          >
            <span className="min-[400px]:hidden">Start</span>
            <span className="hidden min-[400px]:inline">Begin your story</span>
            <ArrowRight aria-hidden="true" className="hidden sm:block" size={15} />
          </Link>
        </div>
      </div>
    </header>
  );
}
