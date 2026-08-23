import Link from "next/link";

import { BrandMark } from "@/features/dashboard/components/brand-mark";

const footerLinks = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#faq", label: "FAQ" },
  { href: "/privacy", label: "Privacy & data" },
  { href: "/demo", label: "Interactive demo" },
  { href: "/sign-in", label: "Sign in" },
  { href: "/sign-up", label: "Create an account" },
] as const;

/** ==> shared footer for public pages with descriptive internal links */
export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[1200px] px-6 py-10 text-sm text-muted">
      <div className="flex flex-col gap-6 border-t border-border pt-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xs">
          <BrandMark />
          <p className="mt-3 text-xs leading-5">
            A private AI voice diary that turns spoken moments into searchable,
            editable memories.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-1">
            {footerLinks.map((link) => (
              <li key={link.href}>
                <Link
                  className="inline-flex min-h-9 items-center rounded-lg text-xs font-semibold text-muted-strong hover:text-accent"
                  href={link.href}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="mt-8 text-xs">
        © {new Date().getFullYear()} MemoraVoice AI. Place labels ©{" "}
        <a
          className="underline decoration-border underline-offset-2 hover:text-accent"
          href="https://www.openstreetmap.org/copyright"
          rel="noopener noreferrer"
          target="_blank"
        >
          OpenStreetMap contributors
        </a>
        .
      </p>
    </footer>
  );
}
