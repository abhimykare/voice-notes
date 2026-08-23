import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { landingFaqs } from "@/features/landing/content";
import { LandingPage } from "@/features/landing/components/landing-page";

describe("LandingPage", () => {
  it("renders one H1 and a logical section outline in server HTML", () => {
    render(<LandingPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: /Speak the moment/ }),
    ).toBeInTheDocument();
    for (const name of [
      "Your voice in. A memory you can return to.",
      "Helpful technology, clear boundaries.",
      "Good to know before you start.",
    ]) {
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
    }
  });

  it("exposes every FAQ answer in the HTML so crawlers can read it", () => {
    render(<LandingPage />);

    for (const faq of landingFaqs) {
      expect(screen.getByText(faq.question)).toBeInTheDocument();
      expect(screen.getByText(faq.answer)).toBeInTheDocument();
    }
  });

  it("links to the real product entry points with descriptive anchors", () => {
    render(<LandingPage />);

    expect(screen.getAllByRole("link", { name: /Record your first memory/ })[0]).toHaveAttribute(
      "href",
      "/sign-up",
    );
    expect(screen.getByRole("link", { name: "Explore the interactive demo" })).toHaveAttribute(
      "href",
      "/demo",
    );
    expect(
      screen.getByRole("link", { name: /how MemoraVoice handles your data/ }),
    ).toHaveAttribute("href", "/privacy");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/sign-up",
    );
  });

  it("does not advertise unsupported capabilities", () => {
    render(<LandingPage />);

    expect(screen.queryByText(/10\+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/demo journal/i)).not.toBeInTheDocument();
  });
});
