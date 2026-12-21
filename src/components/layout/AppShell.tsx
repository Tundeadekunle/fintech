"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  ArrowLeftRight,
  CreditCard,
  TrendingUp,
  PieChart,
  ReceiptText,
  Search,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Bell,
  Send,
  RotateCcw,
  Radio,
  ChartNoAxesCombined,
  ShieldCheck,
  KeyRound,
  LogOut,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { NavTab } from "@/types/finance";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "transfers", label: "Transfers & FX", icon: ArrowLeftRight },
  { id: "cards", label: "Cards", icon: CreditCard },
  { id: "invest", label: "Investments", icon: TrendingUp },
  { id: "analytics", label: "Budgets & Vaults", icon: PieChart },
  { id: "transactions", label: "Ledger", icon: ReceiptText },
  { id: "security", label: "Security & Auth", icon: KeyRound },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    signingOut,
    signOut,
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    privacyMode,
    togglePrivacyMode,
    liveTicker,
    toggleLiveTicker,
    setCommandOpen,
    setActiveModal,
    totalNetWorthUsd,
    transactions,
    setSelectedTransaction,
    resetDemoData,
  } = useFinance();

  const [notifOpen, setNotifOpen] = useState(false);

  const recentAlerts = transactions.slice(0, 4);

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex lg:flex-col w-[264px] shrink-0 border-r border-slate-900/10 dark:border-white/[0.07] bg-surface/90 backdrop-blur-xl sticky top-0 h-screen z-30">
        {/* Brand */}
        <div className="px-6 py-5 flex items-center justify-between border-b border-slate-900/5 dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ChartNoAxesCombined className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <span className="text-[15px] font-bold tracking-tight block leading-none">
                Aurelia
              </span>
              <span className="text-[10px] uppercase tracking-[0.18em] text-ink-muted font-medium">
                Private Treasury
              </span>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold">
            PRO
          </span>
        </div>

        {/* Net Worth Mini Card */}
        <div className="px-4 pt-5 pb-3">
          <div className="rounded-2xl p-3.5 bg-gradient-to-br from-emerald-500/[0.09] via-transparent to-amber-500/[0.06] border border-emerald-500/15">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-ink-secondary">
                Total Net Worth
              </span>
              <span className="text-[10px] font-mono font-semibold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                +11.4%
              </span>
            </div>
            <div className="mt-1.5 text-lg font-bold tracking-tight text-ink">
              <AnimatedNumber value={totalNetWorthUsd} masked={privacyMode} />
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>FDIC Sweep up to $5M active</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "text-ink"
                    : "text-ink-secondary hover:text-ink hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.04]"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sidebarActivePill"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-slate-900/[0.07] dark:bg-white/[0.08] border border-slate-900/10 dark:border-white/[0.08]"
                  />
                )}
                <Icon
                  className={`relative z-10 w-4.5 h-4.5 ${
                    active ? "text-emerald-500" : "text-ink-muted"
                  }`}
                />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile & Reset */}
        <div className="p-4 border-t border-slate-900/5 dark:border-white/[0.06] space-y-3">
          <button
            onClick={resetDemoData}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-slate-900/5 dark:hover:bg-white/[0.05] transition-colors border border-transparent hover:border-slate-900/10 dark:hover:border-white/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Balances
          </button>

          <div className="flex items-center gap-3 px-2 py-1.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-amber-400 flex items-center justify-center text-xs font-bold text-slate-950 shadow-md shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-ink truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-ink-muted truncate">
                {user.tier} ••{user.accountSuffix}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 disabled:opacity-60 transition-colors border border-rose-500/20"
          >
            <LogOut className="w-3.5 h-3.5" />
            {signingOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-20 glass-panel border-x-0 border-t-0 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shrink-0">
              <ChartNoAxesCombined className="w-4 h-4 text-white" />
            </div>

            {/* Command Palette Trigger */}
            <button
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-elevated/90 hover:bg-elevated border border-slate-900/10 dark:border-white/[0.08] text-xs text-ink-secondary hover:text-ink transition-colors w-44 sm:w-64 lg:w-80"
            >
              <Search className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span className="truncate flex-1 text-left">
                Search actions, cards, ledger...
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-canvas text-[10px] font-mono text-ink-muted border border-slate-900/10 dark:border-white/10">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Ticker toggle */}
            <button
              onClick={toggleLiveTicker}
              title="Toggle live simulated market quotes"
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                liveTicker
                  ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                  : "bg-elevated text-ink-muted border-slate-900/10 dark:border-white/[0.08]"
              }`}
            >
              <Radio
                className={`w-3.5 h-3.5 ${liveTicker ? "animate-pulse" : ""}`}
              />
              <span>{liveTicker ? "Live Markets" : "Markets Paused"}</span>
            </button>

            {/* Privacy Mode */}
            <button
              onClick={togglePrivacyMode}
              title={privacyMode ? "Show balances" : "Hide balances (Privacy mode)"}
              className={`p-2 rounded-xl border transition-colors ${
                privacyMode
                  ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                  : "bg-elevated text-ink-secondary hover:text-ink border-slate-900/10 dark:border-white/[0.08]"
              }`}
              aria-label="Toggle privacy mode"
            >
              {privacyMode ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              title="Switch light / dark theme"
              className="p-2 rounded-xl bg-elevated text-ink-secondary hover:text-ink border border-slate-900/10 dark:border-white/[0.08] transition-colors"
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl bg-elevated text-ink-secondary hover:text-ink border border-slate-900/10 dark:border-white/[0.08] transition-colors"
                aria-label="Activity notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500" />
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNotifOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2 w-80 rounded-2xl surface-card shadow-2xl shadow-black/30 p-3 z-40"
                    >
                      <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-900/10 dark:border-white/[0.07]">
                        <span className="text-xs font-semibold text-ink">
                          Recent Activity
                        </span>
                        <button
                          onClick={() => {
                            setNotifOpen(false);
                            setActiveTab("transactions");
                          }}
                          className="text-[11px] font-medium text-emerald-500 hover:underline"
                        >
                          View all
                        </button>
                      </div>
                      <div className="space-y-1">
                        {recentAlerts.map((tx) => (
                          <button
                            key={tx.id}
                            onClick={() => {
                              setNotifOpen(false);
                              setSelectedTransaction(tx);
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-elevated transition-colors flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-ink truncate">
                                {tx.merchant}
                              </p>
                              <p className="text-[11px] text-ink-muted truncate">
                                {tx.subtitle}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-mono font-semibold shrink-0 ${
                                tx.amount > 0 ? "text-emerald-500" : "text-ink"
                              }`}
                            >
                              <AnimatedNumber
                                value={tx.amount}
                                currency={tx.currency}
                                signed
                                masked={privacyMode}
                              />
                            </span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Primary CTA */}
            <button
              onClick={() => setActiveModal({ type: "send" })}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-all shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Send Money</span>
            </button>

            {/* Mobile Sign Out */}
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              title="Sign out"
              aria-label="Sign out"
              className="lg:hidden p-2 rounded-xl bg-elevated text-rose-500 hover:bg-rose-500/10 border border-slate-900/10 dark:border-white/[0.08] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* VIEW CONTENT */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-panel border-x-0 border-b-0 px-2 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl transition-colors ${
                active ? "text-emerald-500" : "text-ink-muted"
              }`}
            >
              <Icon className="w-4.5 h-4.5" />
              <span className="text-[10px] font-medium">
                {item.label.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
