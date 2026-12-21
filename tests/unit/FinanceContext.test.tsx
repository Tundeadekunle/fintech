import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FinanceProvider, useFinance } from "@/context/FinanceContext";
import type { AuthUser } from "@/types/auth";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

const testUser: AuthUser = {
  id: "usr-custom",
  name: "Marcus Sterling",
  email: "marcus.sterling@aurelia.finance",
  initials: "MS",
  tier: "Institutional Pro",
  accountSuffix: "4419",
};

function createWrapper(user?: AuthUser) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <FinanceProvider user={user}>{children}</FinanceProvider>;
  };
}

describe("FinanceContext state & actions", () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockRefresh.mockReset();
    window.localStorage.clear();
  });

  it("throws when useFinance is called outside FinanceProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useFinance())).toThrow(
      /useFinance must be used inside FinanceProvider/i
    );
    spy.mockRestore();
  });

  it("initializes personalized user data, computed net worth, and toggles", () => {
    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    expect(result.current.user.name).toBe("Marcus Sterling");
    expect(result.current.cards[0].holderName).toBe("MARCUS STERLING");
    expect(result.current.totalCashUsd).toBeGreaterThan(90000);
    expect(result.current.totalInvestmentsUsd).toBeGreaterThan(100000);
    expect(result.current.totalVaultsUsd).toBeGreaterThan(90000);
    expect(result.current.totalNetWorthUsd).toBeCloseTo(
      result.current.totalCashUsd +
        result.current.totalInvestmentsUsd +
        result.current.totalVaultsUsd,
      2
    );

    act(() => {
      result.current.toggleTheme();
      result.current.togglePrivacyMode();
      result.current.toggleLiveTicker();
    });

    expect(result.current.theme).toBe("light");
    expect(result.current.privacyMode).toBe(true);
    expect(result.current.liveTicker).toBe(false);
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("executes sendMoney, rejects insufficient funds, and updates budgets & ledger", () => {
    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    const initialUsd = result.current.wallets.find((w) => w.currency === "USD")!.balance;
    const initialTxCount = result.current.transactions.length;
    const initialDining = result.current.budgets.find((b) => b.category === "Dining")!.spent;

    let ok = false;
    act(() => {
      ok = result.current.sendMoney({
        recipientId: "rec-1",
        amount: 250,
        currency: "USD",
        note: "Team lunch",
        category: "Dining",
      });
    });

    expect(ok).toBe(true);
    expect(result.current.wallets.find((w) => w.currency === "USD")!.balance).toBeCloseTo(
      initialUsd - 250,
      2
    );
    expect(result.current.transactions.length).toBe(initialTxCount + 1);
    expect(result.current.transactions[0].note).toBe("Team lunch");
    expect(result.current.budgets.find((b) => b.category === "Dining")!.spent).toBeCloseTo(
      initialDining + 250,
      2
    );

    // Rejects overdraft
    act(() => {
      ok = result.current.sendMoney({
        recipientId: "rec-1",
        amount: 999_999_999,
        currency: "USD",
      });
    });
    expect(ok).toBe(false);

    // Rejects non-positive
    act(() => {
      ok = result.current.sendMoney({
        recipientId: "rec-1",
        amount: 0,
        currency: "USD",
      });
    });
    expect(ok).toBe(false);
  });

  it("handles addFunds and convertCurrency including new currency wallets", () => {
    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    const initialUsd = result.current.wallets.find((w) => w.currency === "USD")!.balance;

    act(() => {
      result.current.addFunds({
        amount: 5000,
        currency: "USD",
        source: "FedNow Instant Settlement",
      });
    });
    expect(result.current.wallets.find((w) => w.currency === "USD")!.balance).toBeCloseTo(
      initialUsd + 5000,
      2
    );

    // Add funds into a new currency wallet (CHF)
    act(() => {
      result.current.addFunds({
        amount: 1200,
        currency: "CHF",
        source: "UBS Wire",
      });
    });
    expect(result.current.wallets.find((w) => w.currency === "CHF")?.balance).toBe(1200);

    // Convert USD -> CAD (creates new CAD wallet)
    let converted = false;
    act(() => {
      converted = result.current.convertCurrency({
        from: "USD",
        to: "CAD",
        amount: 1000,
      });
    });
    expect(converted).toBe(true);
    expect(result.current.wallets.find((w) => w.currency === "CAD")?.balance).toBeGreaterThan(1000);

    // Reject same-currency conversion
    act(() => {
      converted = result.current.convertCurrency({
        from: "USD",
        to: "USD",
        amount: 100,
      });
    });
    expect(converted).toBe(false);
  });

  it("manages cards: freeze, limit, security toggles, and issuing a new virtual card", () => {
    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    const cardId = result.current.cards[0].id;
    const initialOnline = result.current.cards[0].settings.onlinePayments;

    act(() => {
      result.current.toggleCardFreeze(cardId);
      result.current.updateCardLimit(cardId, 18000);
      result.current.toggleCardSetting(cardId, "onlinePayments");
    });

    expect(result.current.cards[0].frozen).toBe(true);
    expect(result.current.cards[0].monthlyLimit).toBe(18000);
    expect(result.current.cards[0].settings.onlinePayments).toBe(!initialOnline);

    act(() => {
      result.current.createVirtualCard({
        label: "SaaS Ops",
        monthlyLimit: 3500,
        finish: "cobalt",
        type: "Virtual Multi-Use",
        currency: "USD",
      });
    });

    expect(result.current.cards[0].label).toBe("SaaS Ops");
    expect(result.current.cards[0].holderName).toBe("MARCUS STERLING");
    expect(result.current.cards[0].monthlyLimit).toBe(3500);
  });

  it("executes buy and sell trades and enforces buying power / position checks", () => {
    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    const initialShares = result.current.investments.find((a) => a.symbol === "NVDA")!.shares;
    const initialUsd = result.current.wallets.find((w) => w.currency === "USD")!.balance;

    let ok = false;
    act(() => {
      ok = result.current.executeTrade({
        symbol: "NVDA",
        side: "buy",
        usdAmount: 1000,
      });
    });
    expect(ok).toBe(true);
    expect(result.current.wallets.find((w) => w.currency === "USD")!.balance).toBeCloseTo(
      initialUsd - 1000,
      2
    );
    expect(result.current.investments.find((a) => a.symbol === "NVDA")!.shares).toBeGreaterThan(
      initialShares
    );

    // Sell $500 of NVDA
    act(() => {
      ok = result.current.executeTrade({
        symbol: "NVDA",
        side: "sell",
        usdAmount: 500,
      });
    });
    expect(ok).toBe(true);
    expect(result.current.wallets.find((w) => w.currency === "USD")!.balance).toBeCloseTo(
      initialUsd - 500,
      2
    );

    // Reject selling more than owned
    act(() => {
      ok = result.current.executeTrade({
        symbol: "NVDA",
        side: "sell",
        usdAmount: 999_999_999,
      });
    });
    expect(ok).toBe(false);
  });

  it("manages budgets, vaults, scheduled payments, recipients, transaction edits, and demo reset", () => {
    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    const budgetId = result.current.budgets[0].id;
    act(() => {
      result.current.updateBudgetLimit(budgetId, 6500);
    });
    expect(result.current.budgets[0].limit).toBe(6500);

    // Create vault & transfer
    let created = false;
    act(() => {
      created = result.current.createVault({
        name: "Art Fund",
        target: 20000,
        initialDeposit: 2000,
        accent: "#10B981",
      });
    });
    expect(created).toBe(true);
    const newVaultId = result.current.vaults[0].id;
    expect(result.current.vaults[0].current).toBe(2000);

    act(() => {
      result.current.transferVault({
        vaultId: newVaultId,
        amount: 500,
        direction: "deposit",
      });
    });
    expect(result.current.vaults[0].current).toBe(2500);

    act(() => {
      result.current.transferVault({
        vaultId: newVaultId,
        amount: 1000,
        direction: "withdraw",
      });
    });
    expect(result.current.vaults[0].current).toBe(1500);

    // Toggle scheduled payment
    const spId = result.current.scheduled[0].id;
    const wasActive = result.current.scheduled[0].active;
    act(() => {
      result.current.toggleScheduledPayment(spId);
    });
    expect(result.current.scheduled[0].active).toBe(!wasActive);

    // Add recipient
    act(() => {
      result.current.addRecipient({
        name: "Amina Bello",
        bank: "Standard Chartered",
        handle: "@amina.b",
        currency: "GBP",
      });
    });
    expect(result.current.recipients[0].initials).toBe("AB");

    // Update transaction details
    const txId = result.current.transactions[0].id;
    act(() => {
      result.current.setSelectedTransaction(result.current.transactions[0]);
      result.current.updateTransactionDetails(txId, {
        note: "Audited Q4",
        category: "Software",
      });
    });
    expect(result.current.transactions[0].note).toBe("Audited Q4");
    expect(result.current.transactions[0].category).toBe("Software");

    // Reset demo data restores defaults
    act(() => {
      result.current.resetDemoData();
    });
    expect(result.current.budgets[0].limit).toBe(5200);
    expect(result.current.vaults.some((v) => v.name === "Art Fund")).toBe(false);
  });

  it("calls /api/auth/signout and navigates to /login on signOut", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    const { result } = renderHook(() => useFinance(), {
      wrapper: createWrapper(testUser),
    });

    await act(async () => {
      await result.current.signOut();
    });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith("/api/auth/signout", { method: "POST" });
      expect(mockPush).toHaveBeenCalledWith("/login");
      expect(mockRefresh).toHaveBeenCalled();
    });
  });
});
