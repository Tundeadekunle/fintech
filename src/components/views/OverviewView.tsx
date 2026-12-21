"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Plus,
  RefreshCw,
  CreditCard,
  Copy,
  Check,
  ArrowUpRight,
  Snowflake,
  Unlock,
  Search,
  ChevronRight,
  Landmark,
  TrendingUp,
  Vault,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { TimeRange } from "@/types/finance";
import { formatCurrency, NET_WORTH_SERIES } from "@/data/mockData";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { NetWorthChart } from "@/components/charts/NetWorthChart";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { SpendingDonut } from "@/components/charts/SpendingDonut";

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 280, damping: 26 },
  },
};

export function OverviewView() {
  const {
    user,
    wallets,
    cards,
    transactions,
    budgets,
    vaults,
    totalCashUsd,
    totalInvestmentsUsd,
    totalVaultsUsd,
    totalNetWorthUsd,
    privacyMode,
    setActiveModal,
    setActiveTab,
    setSelectedTransaction,
    toggleCardFreeze,
  } = useFinance();

  const [range, setRange] = useState<TimeRange>("1M");
  const [txSearch, setTxSearch] = useState("");
  const [copiedWallet, setCopiedWallet] = useState<string | null>(null);

  const primaryCard = cards[0];

  const filteredTx = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions
      .filter(
        (t) =>
          !q ||
          t.merchant.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 7);
  }, [transactions, txSearch]);

  const copyAccount = (id: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedWallet(id);
    setTimeout(() => setCopiedWallet(null), 1600);
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-6"
    >
      {/* Greeting + Quick Actions */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4"
      >
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
            Private Treasury Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Good evening, {user.name.split(" ")[0]}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveModal({ type: "send" })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-all shadow-md shadow-emerald-500/20"
          >
            <Send className="w-3.5 h-3.5" />
            Send Money
          </button>
          <button
            onClick={() => setActiveModal({ type: "deposit" })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl surface-card hover:bg-elevated text-ink font-semibold text-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-500" />
            Add Funds
          </button>
          <button
            onClick={() => setActiveModal({ type: "fx" })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl surface-card hover:bg-elevated text-ink font-semibold text-xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
            Convert FX
          </button>
          <button
            onClick={() => setActiveModal({ type: "newCard" })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl surface-card hover:bg-elevated text-ink font-semibold text-xs transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5 text-sky-400" />
            New Card
          </button>
        </div>
      </motion.div>

      {/* HERO ROW: Net Worth Chart (8 cols) + Primary Card Widget (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <motion.section
          variants={itemVariants}
          className="xl:col-span-8 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
            <div>
              <p className="text-xs font-medium text-ink-secondary">
                Consolidated Net Worth (USD)
              </p>
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ink mt-1">
                <AnimatedNumber value={totalNetWorthUsd} masked={privacyMode} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="rounded-2xl bg-elevated/70 px-3 py-2 border border-slate-900/5 dark:border-white/[0.06]">
                <div className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                  <Landmark className="w-3 h-3 text-emerald-500" />
                  <span>Cash</span>
                </div>
                <p className="font-mono text-xs font-bold text-ink mt-0.5">
                  {formatCurrency(totalCashUsd, "USD", {
                    compact: true,
                    masked: privacyMode,
                  })}
                </p>
              </div>
              <div className="rounded-2xl bg-elevated/70 px-3 py-2 border border-slate-900/5 dark:border-white/[0.06]">
                <div className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                  <TrendingUp className="w-3 h-3 text-amber-400" />
                  <span>Invested</span>
                </div>
                <p className="font-mono text-xs font-bold text-ink mt-0.5">
                  {formatCurrency(totalInvestmentsUsd, "USD", {
                    compact: true,
                    masked: privacyMode,
                  })}
                </p>
              </div>
              <div className="rounded-2xl bg-elevated/70 px-3 py-2 border border-slate-900/5 dark:border-white/[0.06]">
                <div className="flex items-center gap-1.5 text-[10px] text-ink-muted">
                  <Vault className="w-3 h-3 text-indigo-400" />
                  <span>Vaults</span>
                </div>
                <p className="font-mono text-xs font-bold text-ink mt-0.5">
                  {formatCurrency(totalVaultsUsd, "USD", {
                    compact: true,
                    masked: privacyMode,
                  })}
                </p>
              </div>
            </div>
          </div>

          <NetWorthChart
            data={NET_WORTH_SERIES[range]}
            range={range}
            onRangeChange={setRange}
            currentNetWorth={totalNetWorthUsd}
            privacyMode={privacyMode}
          />
        </motion.section>

        {/* Primary Card Panel */}
        <motion.section
          variants={itemVariants}
          className="xl:col-span-4 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-ink">Primary Card</h2>
              <p className="text-xs text-ink-muted">
                Click card to flip & inspect details
              </p>
            </div>
            <button
              onClick={() => setActiveTab("cards")}
              className="text-xs font-semibold text-emerald-500 hover:underline inline-flex items-center gap-0.5"
            >
              All {cards.length} <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {primaryCard && (
            <div className="flex justify-center">
              <InteractiveCard card={primaryCard} privacyMode={privacyMode} />
            </div>
          )}

          {primaryCard && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-ink-secondary">Monthly Limit Usage</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatCurrency(primaryCard.monthlySpent, primaryCard.currency, {
                      masked: privacyMode,
                    })}{" "}
                    /{" "}
                    {formatCurrency(primaryCard.monthlyLimit, primaryCard.currency, {
                      compact: true,
                    })}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-elevated overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.min(
                        100,
                        (primaryCard.monthlySpent / primaryCard.monthlyLimit) * 100
                      )}%`,
                    }}
                    transition={{ duration: 0.6 }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => toggleCardFreeze(primaryCard.id)}
                  className={`py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                    primaryCard.frozen
                      ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                      : "bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 text-ink border-slate-900/10 dark:border-white/[0.08]"
                  }`}
                >
                  {primaryCard.frozen ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" /> Unfreeze
                    </>
                  ) : (
                    <>
                      <Snowflake className="w-3.5 h-3.5" /> Freeze Card
                    </>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("cards")}
                  className="py-2.5 rounded-xl bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 text-ink text-xs font-semibold border border-slate-900/10 dark:border-white/[0.08] transition-colors"
                >
                  Card Controls
                </button>
              </div>
            </div>
          )}
        </motion.section>
      </div>

      {/* MULTI-CURRENCY WALLETS STRIP */}
      <motion.section variants={itemVariants} className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink">Multi-Currency Treasury Wallets</h2>
          <button
            onClick={() => setActiveModal({ type: "fx" })}
            className="text-xs font-semibold text-emerald-500 hover:underline inline-flex items-center gap-1"
          >
            FX Desk <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {wallets.map((w) => (
            <motion.div
              key={w.id}
              whileHover={{ y: -3 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/10 flex items-center justify-center font-mono text-xs font-bold text-ink">
                    {w.flag}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-ink">{w.currency}</p>
                    <p className="text-[11px] text-ink-muted truncate max-w-[140px]">
                      {w.name}
                    </p>
                  </div>
                </div>
                {w.apy && (
                  <span className="whitespace-nowrap shrink-0 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                    {w.apy}% APY
                  </span>
                )}
              </div>

              <div>
                <div className="text-xl font-bold text-ink tracking-tight">
                  <AnimatedNumber
                    value={w.balance}
                    currency={w.currency}
                    masked={privacyMode}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <button
                    onClick={() => copyAccount(w.id, w.ibanOrAccount)}
                    className="font-mono text-ink-muted hover:text-ink inline-flex items-center gap-1 transition-colors"
                    title="Copy account / IBAN"
                  >
                    <span className="truncate max-w-[125px]">
                      {w.ibanOrAccount}
                    </span>
                    {copiedWallet === w.id ? (
                      <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 shrink-0 opacity-60" />
                    )}
                  </button>
                  <button
                    onClick={() =>
                      setActiveModal({ type: "deposit", currency: w.currency })
                    }
                    className="font-semibold text-emerald-500 opacity-85 hover:opacity-100"
                  >
                    + Top up
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* BOTTOM ROW: Recent Transactions (7 cols) + Spending & Vaults (5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <motion.section
          variants={itemVariants}
          className="xl:col-span-7 surface-card rounded-3xl p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-ink">Recent Activity</h2>
              <p className="text-xs text-ink-muted">
                Click any entry to inspect receipt & edit memo
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder="Filter..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-elevated border border-slate-900/10 dark:border-white/[0.08] text-xs text-ink w-36 sm:w-44 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                onClick={() => setActiveTab("transactions")}
                className="text-xs font-semibold text-emerald-500 hover:underline shrink-0"
              >
                Full Ledger
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-900/5 dark:divide-white/[0.06]">
            {filteredTx.map((tx) => (
              <motion.button
                key={tx.id}
                layout
                onClick={() => setSelectedTransaction(tx)}
                className="w-full py-3 px-2 -mx-2 rounded-xl hover:bg-elevated/70 transition-colors flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      tx.amount > 0
                        ? "bg-emerald-500/15 text-emerald-500"
                        : tx.type === "fx"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-elevated text-ink-secondary"
                    }`}
                  >
                    {tx.merchant.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">
                      {tx.merchant}
                    </p>
                    <p className="text-xs text-ink-muted truncate">
                      {tx.category} · {tx.subtitle}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p
                    className={`font-mono text-sm font-bold ${
                      tx.amount > 0 ? "text-emerald-500" : "text-ink"
                    }`}
                  >
                    {formatCurrency(tx.amount, tx.currency, {
                      signed: true,
                      masked: privacyMode,
                    })}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {new Date(tx.date).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.section>

        <motion.section
          variants={itemVariants}
          className="xl:col-span-5 flex flex-col gap-5"
        >
          {/* Spending Donut */}
          <div className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-ink">
                  December Spend Breakdown
                </h2>
                <p className="text-xs text-ink-muted">Hover ring to inspect</p>
              </div>
              <button
                onClick={() => setActiveTab("analytics")}
                className="text-xs font-semibold text-emerald-500 hover:underline"
              >
                Budgets
              </button>
            </div>
            <SpendingDonut budgets={budgets} privacyMode={privacyMode} />
          </div>

          {/* Savings Vaults Summary */}
          <div className="surface-card rounded-3xl p-5 sm:p-6 flex-1">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-bold text-ink">High-Yield Vaults</h2>
              <button
                onClick={() => setActiveModal({ type: "newVault" })}
                className="text-xs font-semibold text-emerald-500 hover:underline"
              >
                + New Vault
              </button>
            </div>
            <div className="space-y-3.5">
              {vaults.slice(0, 3).map((v) => {
                const pct = Math.min(100, (v.current / v.target) * 100);
                return (
                  <div key={v.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">{v.name}</span>
                      <span className="font-mono text-ink-secondary">
                        {formatCurrency(v.current, "USD", {
                          compact: true,
                          masked: privacyMode,
                        })}{" "}
                        /{" "}
                        {formatCurrency(v.target, "USD", { compact: true })}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-elevated overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6 }}
                        style={{ backgroundColor: v.accent }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>
      </div>
    </motion.div>
  );
}
