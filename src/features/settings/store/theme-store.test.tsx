import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ThemeHydrator,
  useThemeStore,
} from "@/features/settings/store/theme-store";

describe("persisted theme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
    document.documentElement.removeAttribute("data-theme");
    useThemeStore.setState({ hasHydrated: false, theme: "system" });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        addEventListener: vi.fn(),
        matches: false,
        removeEventListener: vi.fn(),
      }),
    });
  });

  it("rehydrates the saved choice and keeps later changes", async () => {
    localStorage.setItem(
      "memoravoice-theme",
      JSON.stringify({ state: { theme: "dark" }, version: 0 }),
    );

    render(<ThemeHydrator />);

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("dark");
      expect(useThemeStore.getState().hasHydrated).toBe(true);
    });

    act(() => useThemeStore.getState().setTheme("light"));

    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe("light");
      expect(document.documentElement).not.toHaveClass("dark");
    });

    const persisted = JSON.parse(
      localStorage.getItem("memoravoice-theme") ?? "{}",
    ) as { state?: { theme?: string } };
    expect(persisted.state?.theme).toBe("light");
  });
});
