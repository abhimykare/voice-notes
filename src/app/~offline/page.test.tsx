import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import OfflinePage from "./page";

describe("OfflinePage", () => {
  it("offers a clear route back to cached memories", () => {
    render(<OfflinePage />);

    expect(
      screen.getByRole("heading", { name: "Your memories are still close." }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open offline memories" }),
    ).toHaveAttribute("href", "/offline-memories");
  });
});
