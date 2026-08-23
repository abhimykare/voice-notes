"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { MemoryIllustration } from "@/components/illustrations/memory-illustration";
import { BrandMark } from "@/features/dashboard/components/brand-mark";
import { authClient } from "@/lib/auth/auth-client";
import type { AuthProviderAvailability } from "@/lib/auth/provider-availability";

type AuthMode = "login" | "register" | "magic-link";

const noOptionalProviders: AuthProviderAvailability = {
  google: false,
  magicLink: false,
};

const genericAuthErrorMessage =
  "Sign-in is unavailable right now. Please try again in a moment.";

/**
 * ==> Better Auth returns `{ message }`, while API failures may nest it; never show an empty alert
 */
function readAuthErrorMessage(error: unknown, fallback = genericAuthErrorMessage) {
  if (!error || typeof error !== "object") {
    return fallback;
  }

  const candidate = error as {
    error?: { message?: unknown };
    message?: unknown;
    statusText?: unknown;
  };
  const message =
    (typeof candidate.message === "string" && candidate.message) ||
    (typeof candidate.error?.message === "string" && candidate.error.message) ||
    (typeof candidate.statusText === "string" && candidate.statusText);

  return message && message.trim() ? message : fallback;
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" height="18" viewBox="0 0 18 18" width="18">
      <path d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.797 2.715v2.258h2.909c1.702-1.567 2.684-3.876 2.684-6.614Z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.468-.806 5.956-2.181l-2.91-2.258c-.805.54-1.835.859-3.046.859-2.344 0-4.328-1.585-5.037-3.714H.956v2.332A9 9 0 0 0 9 18Z" fill="#34A853" />
      <path d="M3.963 10.706A5.41 5.41 0 0 1 3.682 9c0-.592.102-1.168.281-1.706V4.962H.956A9 9 0 0 0 0 9c0 1.452.347 2.827.956 4.038l3.007-2.332Z" fill="#FBBC05" />
      <path d="M9 3.58c1.322 0 2.508.454 3.442 1.346l2.581-2.581C13.464.892 11.426 0 9 0A9 9 0 0 0 .956 4.962l3.007 2.332C4.672 5.165 6.656 3.58 9 3.58Z" fill="#EA4335" />
    </svg>
  );
}

interface AuthCardProps {
  callbackURL?: string;
  initialMode?: AuthMode;
  onAuthenticated?: () => void;
  /** ==> which optional sign-in methods the server has configured; unconfigured ones are never rendered */
  providers?: AuthProviderAvailability;
}

export function AuthCard({
  callbackURL = "/app",
  initialMode = "login",
  onAuthenticated,
  providers = noOptionalProviders,
}: AuthCardProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(
    initialMode === "magic-link" && !providers.magicLink ? "login" : initialMode,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const finishAuthentication = () => {
    if (onAuthenticated) {
      onAuthenticated();
      return;
    }

    router.push(callbackURL);
    router.refresh();
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "").trim();

    try {
      if (mode === "magic-link") {
        const result = await authClient.signIn.magicLink({
          callbackURL,
          email,
        });

        if (result.error) {
          throw new Error(readAuthErrorMessage(result.error));
        }

        setSubmitted(true);
        return;
      }

      const result =
        mode === "register"
          ? await authClient.signUp.email({
              callbackURL,
              email,
              name,
              password,
            })
          : await authClient.signIn.email({
              callbackURL,
              email,
              password,
            });

      if (result.error) {
        throw new Error(readAuthErrorMessage(result.error));
      }

      finishAuthentication();
    } catch (authError) {
      setError(readAuthErrorMessage(authError));
    } finally {
      setSubmitting(false);
    }
  };

  const signInWithGoogle = async () => {
    setError(undefined);
    setSubmitting(true);

    try {
      const result = await authClient.signIn.social({
        callbackURL,
        provider: "google",
      });

      if (result?.error) {
        throw new Error(
          readAuthErrorMessage(
            result.error,
            "Google sign-in is unavailable right now. Please try again or use your email.",
          ),
        );
      }
    } catch (authError) {
      setError(
        readAuthErrorMessage(
          authError,
          "Google sign-in is unavailable right now. Please try again or use your email.",
        ),
      );
      setSubmitting(false);
    }
  };

  const changeMode = (nextMode: AuthMode) => {
    setError(undefined);
    setSubmitted(false);
    setMode(nextMode);
  };

  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[1.02fr_0.98fr]">
      <aside
        aria-label="About MemoraVoice"
        className="relative hidden border-r border-[#e5d8ca] bg-[#f7efe3] p-8 text-[#29262e] lg:flex lg:flex-col xl:p-12"
      >
        <Link aria-label="MemoraVoice AI home" className="w-fit rounded-xl" href="/">
          <BrandMark onLight />
        </Link>
        <div className="relative mt-8 min-h-[300px] flex-1 overflow-hidden rounded-[2rem] border border-[#e5d5c5] bg-[#fbf1e2] xl:min-h-[360px]">
          <MemoryIllustration className="absolute inset-0 h-full w-full object-cover object-[66%_center]" />
        </div>
        <div className="mt-8 max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#ebe5ff] px-3 py-2 text-xs font-bold text-[#6656cc]">
            <Sparkles size={14} />
            A softer way to remember
          </span>
          <p className="display-heading mt-5 text-4xl leading-[1.03] font-semibold xl:text-5xl">
            Your voice holds more than words.
          </p>
          <p className="mt-4 max-w-lg text-sm leading-7 text-[#68616b] xl:text-base">
            Capture the tone, texture, and feeling of your days in a private memory space designed around you.
          </p>
          <div className="mt-6 grid gap-3 xl:grid-cols-3">
            {["Live voice-to-memory capture", "Thoughtful AI summaries", "Private and editable by default"].map((feature) => (
              <div className="flex items-start gap-2 text-xs font-semibold text-[#4e4951]" key={feature}>
                <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-white text-[#6656cc]">
                  <Check size={13} />
                </span>
                {feature}
              </div>
            ))}
          </div>
        </div>
      </aside>

      <main className="app-canvas relative flex items-center justify-center px-5 py-10 sm:px-8">
        <Link
          aria-label="MemoraVoice AI home"
          className="absolute top-5 left-5 rounded-xl lg:hidden"
          href="/"
        >
          <BrandMark />
        </Link>
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="mt-16 w-full max-w-md lg:mt-0"
          initial={{ opacity: 0, y: 18 }}
        >
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                animate={{ opacity: 1, scale: 1 }}
                className="premium-surface rounded-2xl px-7 py-14 text-center"
                initial={{ opacity: 0, scale: 0.97 }}
                key="success"
              >
                <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-500/10 text-emerald-600">
                  {mode === "magic-link" ? <Mail size={30} /> : <Check size={31} />}
                </span>
                <h1 className="mt-6 text-2xl font-semibold tracking-[-0.045em]">
                  {mode === "magic-link" ? "Check your inbox" : "Welcome to your memories"}
                </h1>
                <p className="mt-3 text-sm leading-6 text-muted">
                  {mode === "magic-link"
                    ? "A private sign-in link is on its way. It will expire soon for your safety."
                    : "Opening your quiet space now…"}
                </p>
              </motion.div>
            ) : (
              <motion.div animate={{ opacity: 1 }} initial={{ opacity: 0 }} key={mode}>
                <p className="text-[0.68rem] font-bold tracking-[0.16em] text-accent uppercase">
                  {mode === "register" ? "Begin your story" : "Welcome back"}
                </p>
                <h1 className="display-heading mt-3 text-4xl font-semibold text-foreground">
                  {mode === "register"
                    ? "Create your memory space"
                    : mode === "magic-link"
                      ? "Sign in without a password"
                      : "Return to your story"}
                </h1>
                <p className="mt-3 text-sm leading-6 text-muted">
                  {mode === "register"
                    ? "A private home for the moments you tell in your own voice."
                    : "Your memories are right where you left them."}
                </p>

                {providers.google ? (
                  <>
                    <button
                      className="mt-7 flex min-h-13 w-full items-center justify-center gap-3 rounded-xl border border-border bg-surface-raised text-sm font-semibold text-foreground shadow-sm transition hover:border-accent/35 hover:bg-surface"
                      disabled={submitting}
                      onClick={() => void signInWithGoogle()}
                      type="button"
                    >
                      <GoogleMark />
                      Continue with Google
                    </button>
                    <div
                      aria-hidden="true"
                      className="my-6 flex items-center gap-3 text-[0.6875rem] font-bold tracking-[0.12em] text-muted uppercase"
                    >
                      <span className="h-px flex-1 bg-border" />
                      or continue with email
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  </>
                ) : null}

                <form className={providers.google ? undefined : "mt-7"} onSubmit={submit}>
                  {mode === "register" ? (
                    <label className="block">
                      <span className="text-xs font-semibold text-muted-strong">Your name</span>
                      <input
                        autoComplete="name"
                        className="mt-2 min-h-13 w-full rounded-xl border border-border bg-surface-raised px-4 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-ring/10"
                        name="name"
                        placeholder="How should we welcome you?"
                        required
                      />
                    </label>
                  ) : null}
                  <label className={mode === "register" ? "mt-4 block" : "block"}>
                    <span className="text-xs font-semibold text-muted-strong">Email address</span>
                    <div className="relative mt-2">
                      <Mail className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" size={17} />
                      <input
                        autoComplete="email"
                        className="min-h-13 w-full rounded-xl border border-border bg-surface-raised pr-4 pl-11 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-ring/10"
                        name="email"
                        placeholder="you@example.com"
                        required
                        type="email"
                      />
                    </div>
                  </label>
                  {mode !== "magic-link" ? (
                    <label className="mt-4 block">
                      <span className="text-xs font-semibold text-muted-strong">Password</span>
                      <div className="relative mt-2">
                        <LockKeyhole className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" size={17} />
                        <input
                          autoComplete={mode === "register" ? "new-password" : "current-password"}
                          className="min-h-13 w-full rounded-xl border border-border bg-surface-raised pr-12 pl-11 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-ring/10"
                          minLength={8}
                          name="password"
                          placeholder="At least 8 characters"
                          required
                          type={showPassword ? "text" : "password"}
                        />
                        <button
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
                          onClick={() => setShowPassword((visible) => !visible)}
                          type="button"
                        >
                          {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </div>
                    </label>
                  ) : null}
                  <button
                    className="mt-6 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-contrast shadow-sm transition hover:bg-accent-strong"
                    disabled={submitting}
                    type="submit"
                  >
                    {submitting ? (
                      <LoaderCircle className="animate-spin" size={17} />
                    ) : (
                      <ArrowRight size={17} />
                    )}
                    {submitting
                      ? "Opening your space…"
                      : mode === "register"
                        ? "Create my space"
                        : mode === "magic-link"
                          ? "Send magic link"
                          : "Sign in"}
                  </button>
                </form>

                {error ? (
                  <p
                    aria-live="polite"
                    className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                    role="alert"
                  >
                    {error}
                  </p>
                ) : null}

                <div className="mt-6 flex flex-col items-center gap-2 text-sm">
                  <button
                    className="min-h-11 rounded-lg px-3 font-semibold text-accent hover:bg-accent-soft"
                    onClick={() => changeMode(mode === "register" ? "login" : "register")}
                    type="button"
                  >
                    {mode === "register" ? "Already have a space? Sign in" : "New here? Create your space"}
                  </button>
                  {providers.magicLink ? (
                    <button
                      className="min-h-9 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-surface-muted hover:text-foreground"
                      onClick={() => changeMode(mode === "magic-link" ? "login" : "magic-link")}
                      type="button"
                    >
                      {mode === "magic-link" ? "Use a password instead" : "Email me a magic link"}
                    </button>
                  ) : null}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </main>
    </div>
  );
}
