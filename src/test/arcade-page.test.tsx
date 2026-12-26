import type { ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock("@/components/nexora/auth", () => ({
  useAccount: () => ({ token: "", ready: true }),
}));

vi.mock("@/components/nexora/state", () => ({
  useDemo: () => ({ lang: "en" }),
}));

vi.mock("@/components/nexora/layout", () => ({
  PageTitle: ({ title, description }: { title: string; description: string }) => (
    <header>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  ),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { ArcadePage } from "@/components/nexora/arcade";

describe("Arcade page", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ ok: true, data: [] }),
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("renders a full deck and clears pending turn timers when starting a new game", () => {
    render(<ArcadePage />);

    const hiddenCards = screen.getAllByRole("button", { name: "Hidden card" });
    expect(hiddenCards).toHaveLength(12);

    fireEvent.click(hiddenCards[0]!);
    fireEvent.click(hiddenCards[1]!);

    const moves = screen.getByText("Moves").parentElement;
    expect(moves).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "New game" }));
    expect(screen.getByText("Moves").parentElement).toHaveTextContent("0");
    expect(screen.getByText("Matches").parentElement).toHaveTextContent("0");
    expect(screen.getAllByRole("button", { name: "Hidden card" })).toHaveLength(12);

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(screen.getByText("Moves").parentElement).toHaveTextContent("0");
    expect(screen.getByText("Matches").parentElement).toHaveTextContent("0");
    expect(screen.getAllByRole("button", { name: "Hidden card" })).toHaveLength(12);
  });
});
