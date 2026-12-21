"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Send,
  PlusCircle,
  RefreshCw,
  CreditCard,
  Eye,
  Sun,
  LayoutDashboard,
  TrendingUp,
  PieChart,
  ReceiptText,
  ArrowRight,
  Vault,
  KeyRound,
  LogOut,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { formatCurrency } from "@/data/mockData";

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setActiveTab,
    setActiveModal,
    togglePrivacyMode,
    toggleTheme,
    transactions,
    setSelectedTransaction,
    privacyMode,
    signOut,
  } = useFinance();

  const [query, setQuery] = useState("");

  const actions = useMemo(
    () => [
      {
        id: "act-send",
        group: "Quick Actions",
        label: "Send Money / Wire Transfer",
        hint: "Instant settlement",
        icon: Send,
        run: () => setActiveModal({ type: "send" }),
      },
      {
        id: "act-fx",
        group: "Quick Actions",
        label: "Convert Multi-Currency FX",
        hint: "Interbank rate",
        icon: RefreshCw,
        run: () => setActiveModal({ type: "fx" }),
      },
      {
        id: "act-deposit",
        group: "Quick Actions",
        label: "Add Funds to Wallet",
        hint: "ACH / Wire",
        icon: PlusCircle,
        run: () => setActiveModal({ type: "deposit" }),
      },
      {
        id: "act-card",
        group: "Quick Actions",
        label: "Issue New Virtual Card",
        hint: "Custom spend cap",
        icon: CreditCard,
        run: () => setActiveModal({ type: "newCard" }),
      },
      {
        id: "act-vault",
        group: "Quick Actions",
        label: "Create High-Yield Savings Vault",
        hint: "4.85% APY",
        icon: Vault,
        run: () => setActiveModal({ type: "newVault" }),
      },
      {
        id: "act-privacy",
        group: "Preferences",
        label: "Toggle Privacy Mode (Mask Balances)",
        hint: "Hide numbers",
        icon: Eye,
        run: () => togglePrivacyMode(),
      },
      {
        id: "act-theme",
        group: "Preferences",
        label: "Switch Dark / Light Theme",
        hint: "Appearance",
        icon: Sun,
        run: () => toggleTheme(),
      },
      {
        id: "nav-overview",
        group: "Navigation",
        label: "Go to Overview Dashboard",
        hint: "Home",
        icon: LayoutDashboard,
        run: () => setActiveTab("overview"),
      },
      {
        id: "nav-invest",
        group: "Navigation",
        label: "Go to Investments & Portfolio",
        hint: "Equities & Treasury",
        icon: TrendingUp,
        run: () => setActiveTab("invest"),
      },
      {
        id: "nav-analytics",
        group: "Navigation",
        label: "Go to Budgets & Savings Vaults",
        hint: "Analytics",
        icon: PieChart,
        run: () => setActiveTab("analytics"),
      },
      {
        id: "nav-ledger",
        group: "Navigation",
        label: "Go to Full Transactions Ledger",
        hint: "CSV Export",
        icon: ReceiptText,
        run: () => setActiveTab("transactions"),
      },
      {
        id: "nav-security",
        group: "Account",
        label: "Go to Security & Auth (2FA, Passkeys, OAuth)",
        hint: "MFA & Keys",
        icon: KeyRound,
        run: () => setActiveTab("security"),
      },
      {
        id: "act-signout",
        group: "Account",
        label: "Sign Out of Aurelia",
        hint: "End session",
        icon: LogOut,
        run: () => {
          void signOut();
        },
      },
    ],
    [setActiveModal, setActiveTab, togglePrivacyMode, toggleTheme, signOut]
  );

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q)
    );
  }, [actions, query]);

  const matchingTx = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions.slice(0, 3);
    return transactions
      .filter(
        (t) =>
          t.merchant.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 4);
  }, [transactions, query]);

  return (
    <AnimatePresence>
      {commandOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCommandOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="relative z-10 w-full max-w-xl rounded-2xl surface-card shadow-2xl shadow-black/50 overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-900/10 dark:border-white/[0.08]">
              <Search className="w-4.5 h-4.5 text-emerald-500 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command, action, or merchant name..."
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <button
                onClick={() => setCommandOpen(false)}
                className="text-[11px] font-mono px-2 py-0.5 rounded bg-elevated text-ink-muted hover:text-ink"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
              {filteredActions.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Commands & Navigation
                  </p>
                  <div className="space-y-0.5">
                    {filteredActions.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            item.run();
                            setCommandOpen(false);
                            setQuery("");
                          }}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-elevated transition-colors text-left group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-sm font-medium text-ink truncate">
                              {item.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-ink-muted">
                              {item.hint}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchingTx.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Matching Transactions
                  </p>
                  <div className="space-y-0.5">
                    {matchingTx.map((tx) => (
                      <button
                        key={tx.id}
                        onClick={() => {
                          setSelectedTransaction(tx);
                          setCommandOpen(false);
                          setQuery("");
                        }}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-elevated transition-colors text-left"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">
                            {tx.merchant}
                          </p>
                          <p className="text-xs text-ink-muted truncate">
                            {tx.category} • {tx.subtitle}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold shrink-0 ${
                            tx.amount > 0 ? "text-emerald-500" : "text-ink"
                          }`}
                        >
                          {formatCurrency(tx.amount, tx.currency, {
                            signed: true,
                            masked: privacyMode,
                          })}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredActions.length === 0 && matchingTx.length === 0 && (
                <div className="py-10 text-center text-sm text-ink-muted">
                  No results matching &ldquo;{query}&rdquo;
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
