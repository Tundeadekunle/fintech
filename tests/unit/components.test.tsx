import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { AureliaApp } from "@/components/AureliaApp";
import type { AuthUser } from "@/types/auth";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

const sampleUser: AuthUser = {
  id: "usr-elena",
  name: "Elena Vance",
  email: "elena.vance@aurelia.finance",
  initials: "EV",
  tier: "Private Client",
  accountSuffix: "8842",
};

describe("AuthScreen UI", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
  });

  it("fills demo credentials, signs in successfully, and redirects to /", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ user: sampleUser }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<AuthScreen />);

    expect(screen.getByRole("heading", { name: /sign in to aurelia/i })).toBeInTheDocument();

    // Use quick demo access button
    await user.click(screen.getByRole("button", { name: /elena vance/i }));
    expect(screen.getByLabelText(/email address/i)).toHaveValue(
      "elena.vance@aurelia.finance"
    );
    expect(screen.getByLabelText(/^password$/i)).toHaveValue("Aurelia2026!");

    // Toggle password visibility
    await user.click(screen.getByRole("button", { name: /show password/i }));
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute("type", "text");

    // Submit form
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        "/api/auth/signin",
        expect.objectContaining({ method: "POST" })
      );
      expect(mockPush).toHaveBeenCalledWith("/");
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("renders error alert on failed sign-in and supports switching to Create Account", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: "Invalid email or password.",
          fieldErrors: { password: "Enter your password." },
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<AuthScreen />);

    await user.type(screen.getByLabelText(/email address/i), "wrong@aurelia.finance");
    await user.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /invalid email or password/i
    );
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();

    // Switch to Create Account tab
    await user.click(screen.getByRole("tab", { name: /create account/i }));
    expect(screen.getByRole("heading", { name: /open private account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
  });
});

describe("AureliaApp end-to-end component integration", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
    window.localStorage.clear();
  });

  it("renders personalized overview, toggles privacy/theme, opens modals, and signs out", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    render(<AureliaApp user={sampleUser} />);

    // Personalized greeting and sidebar profile
    expect(
      screen.getByRole("heading", { name: /good evening, elena/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Elena Vance")).toBeInTheDocument();
    expect(screen.getByText(/private client ••8842/i)).toBeInTheDocument();

    // Privacy mode masks balances
    await user.click(screen.getByRole("button", { name: /toggle privacy mode/i }));
    expect(screen.getAllByText(/\$••••••/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /toggle privacy mode/i }));

    // Theme toggle switches class on documentElement
    await user.click(screen.getByRole("button", { name: /toggle color theme/i }));
    expect(document.documentElement.classList.contains("light")).toBe(true);

    // Open Add Funds modal and deposit $1,000
    await user.click(screen.getByRole("button", { name: /add funds/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/instant treasury top-up/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /deposit \$2,500\.00/i }));
    expect(await screen.findByText(/added \$2,500\.00/i)).toBeInTheDocument();

    // Sign out from sidebar
    const sidebar = document.querySelector("aside")!;
    await user.click(within(sidebar).getByRole("button", { name: /^sign out$/i }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/api/auth/signout", { method: "POST" });
      expect(mockPush).toHaveBeenCalledWith("/login");
    });
  });

  it("navigates across Transfers, Cards, Investments, Analytics, and Ledger views", async () => {
    const user = userEvent.setup();
    render(<AureliaApp user={sampleUser} />);

    // Transfers & FX
    await user.click(screen.getByRole("button", { name: /transfers & fx/i }));
    expect(
      await screen.findByRole("heading", { name: /transfers & interbank fx/i })
    ).toBeInTheDocument();

    // Execute FX conversion
    await user.click(screen.getByRole("button", { name: /execute spot conversion/i }));
    expect(await screen.findByText(/converted \$2,500\.00/i)).toBeInTheDocument();

    // Cards Studio
    await user.click(screen.getAllByRole("button", { name: /^cards$/i })[0]);
    expect(await screen.findByRole("heading", { name: /cards studio/i })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /freeze card immediately/i }));
    expect(await screen.findByRole("button", { name: /unfreeze card/i })).toBeInTheDocument();

    // Investments
    await user.click(screen.getAllByRole("button", { name: /investments/i })[0]);
    expect(
      await screen.findByRole("heading", { name: /investments portfolio/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^crypto$/i }));
    expect(screen.getByText("Bitcoin")).toBeInTheDocument();
    expect(screen.queryByText("Apple Inc.")).not.toBeInTheDocument();

    // Budgets & Vaults
    await user.click(screen.getAllByRole("button", { name: /budgets & vaults/i })[0]);
    expect(
      await screen.findByRole("heading", { name: /budgets & high-yield vaults/i })
    ).toBeInTheDocument();

    // Ledger + Receipt Drawer
    await user.click(screen.getAllByRole("button", { name: /^ledger$/i })[0]);
    expect(
      await screen.findByRole("heading", { name: /transactions ledger/i })
    ).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search merchant/i);
    await user.type(searchInput, "Le Bernardin");
    expect(screen.getByText("Le Bernardin")).toBeInTheDocument();
    await user.click(screen.getByText("Le Bernardin"));

    const drawer = await screen.findByRole("dialog", {
      name: /transaction receipt details/i,
    });
    expect(within(drawer).getByText(/transaction receipt/i)).toBeInTheDocument();
    await user.click(within(drawer).getByRole("button", { name: /close receipt/i }));
  });

  it("opens Command Palette via button and filters actions including Sign Out", async () => {
    const user = userEvent.setup();
    render(<AureliaApp user={sampleUser} />);

    await user.click(screen.getByRole("button", { name: /search actions, cards, ledger/i }));
    const palette = await screen.findByRole("dialog", { name: /command palette/i });
    const input = within(palette).getByPlaceholderText(/type a command/i);

    await user.type(input, "Sign Out");
    expect(within(palette).getByText(/sign out of aurelia/i)).toBeInTheDocument();
  });
});
