import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthCard } from "@/features/auth/components/auth-card";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth/auth-client", () => ({
  authClient: {
    signIn: { email: vi.fn(), magicLink: vi.fn(), social: vi.fn() },
    signUp: { email: vi.fn() },
  },
}));

describe("AuthCard", () => {
  it("shows only email and password when no optional providers are configured", () => {
    render(<AuthCard initialMode="login" />);

    expect(screen.getByRole("heading", { name: "Return to your story" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Continue with Google/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /magic link/i })).not.toBeInTheDocument();
  });

  it("renders Google and magic-link options only when the server has configured them", () => {
    render(
      <AuthCard initialMode="login" providers={{ google: true, magicLink: true }} />,
    );

    expect(screen.getByRole("button", { name: /Continue with Google/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Email me a magic link" })).toBeInTheDocument();
  });

  it("falls back to password sign-in when asked for an unconfigured magic link", () => {
    render(<AuthCard initialMode="magic-link" providers={{ google: false, magicLink: false }} />);

    expect(screen.getByRole("heading", { name: "Return to your story" })).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });
});
