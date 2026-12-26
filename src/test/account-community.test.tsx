import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  accountRequest: vi.fn(),
  accept: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useNavigate: () => mocks.navigate,
}));

vi.mock("@/components/nexora/state", () => ({
  useDemo: () => ({ lang: "en" }),
}));

vi.mock("@/components/nexora/auth", () => ({
  accountRequest: mocks.accountRequest,
  useAccount: () => ({
    user: null,
    token: "",
    ready: true,
    accept: mocks.accept,
    signOut: vi.fn(),
  }),
}));

vi.mock("@/components/nexora/layout", () => ({
  PageTitle: ({ title }: { title: string }) => <h1>{title}</h1>,
  Empty: ({ title, description }: { title: string; description: string }) => (
    <section>
      <h2>{title}</h2>
      <p>{description}</p>
    </section>
  ),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { AccountPage } from "@/components/nexora/account-community";

describe("account form validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces username and password constraints before a registration can be valid", () => {
    render(<AccountPage />);
    fireEvent.click(screen.getByRole("button", { name: "Create a new account" }));

    const displayName = screen.getByLabelText("Display name");
    const username = screen.getByLabelText("Username");
    const password = screen.getByLabelText("Password");
    const form = screen.getByRole("heading", { name: "Join NEXORA." }).parentElement
      ?.parentElement?.querySelector("form");

    expect(form).not.toBeNull();
    expect(username).toHaveAttribute("minLength", "3");
    expect(username).toHaveAttribute("maxLength", "24");
    expect(username).toHaveAttribute("pattern", "[A-Za-z0-9][A-Za-z0-9_-]{2,23}");
    expect(password).toHaveAttribute("minLength", "12");
    expect(password).toHaveAttribute("maxLength", "128");

    fireEvent.change(displayName, { target: { value: "Creator" } });
    fireEvent.change(username, { target: { value: "ab" } });
    fireEvent.change(password, { target: { value: "short" } });
    expect((form as HTMLFormElement).checkValidity()).toBe(false);

    fireEvent.change(username, { target: { value: "creator_01" } });
    fireEvent.change(password, { target: { value: "secure-passphrase-2026" } });
    expect((form as HTMLFormElement).checkValidity()).toBe(true);
    expect(mocks.accountRequest).not.toHaveBeenCalled();
  });
});
