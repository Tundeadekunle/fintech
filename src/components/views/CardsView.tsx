"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Snowflake,
  Unlock,
  Wifi,
  Globe,
  ShoppingBag,
  Banknote,
  Shield,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { InteractiveCard } from "@/components/ui/InteractiveCard";
import { formatCurrency } from "@/data/mockData";
import { VirtualCard } from "@/types/finance";

export function CardsView() {
  const {
    cards,
    transactions,
    privacyMode,
    toggleCardFreeze,
    updateCardLimit,
    toggleCardSetting,
    setActiveModal,
    setSelectedTransaction,
  } = useFinance();

  const [selectedCardId, setSelectedCardId] = useState(cards[0]?.id || "");
  const activeCard =
    cards.find((c) => c.id === selectedCardId) || cards[0] || null;

  const cardTransactions = useMemo(() => {
    if (!activeCard) return [];
    return transactions.filter((t) => t.cardLast4 === activeCard.last4);
  }, [transactions, activeCard]);

  const settingRows: {
    key: keyof VirtualCard["settings"];
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      key: "contactless",
      label: "Contactless & Apple Pay",
      desc: "Tap-to-pay terminals and digital wallets",
      icon: Wifi,
    },
    {
      key: "onlinePayments",
      label: "Online & E-Commerce",
      desc: "Card-not-present web and SaaS billing",
      icon: ShoppingBag,
    },
    {
      key: "international",
      label: "International Spend",
      desc: "Zero FX markup payments abroad",
      icon: Globe,
    },
    {
      key: "atmWithdrawals",
      label: "ATM Cash Withdrawals",
      desc: "Global fee-free ATM access up to $2,500/mo",
      icon: Banknote,
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
            Corporate & Private Issuance
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Cards Studio
          </h1>
        </div>

        <button
          onClick={() => setActiveModal({ type: "newCard" })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-500/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Issue New Virtual Card
        </button>
      </div>

      {/* Card selector strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const isSelected = activeCard?.id === card.id;
          return (
            <button
              key={card.id}
              onClick={() => setSelectedCardId(card.id)}
              className={`text-left rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 ${
                isSelected
                  ? "surface-card border-emerald-500/60 ring-1 ring-emerald-500/30 shadow-lg"
                  : "surface-card hover:bg-elevated/60"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-ink truncate">
                    {card.label}
                  </span>
                  {card.frozen && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400">
                      Frozen
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-ink-muted mt-1">
                  •••• {card.last4} · {card.type}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-xs font-bold text-ink">
                  {formatCurrency(card.monthlySpent, card.currency, {
                    masked: privacyMode,
                  })}
                </p>
                <p className="text-[10px] text-ink-muted">
                  of {formatCurrency(card.monthlyLimit, card.currency, { compact: true })}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Card Workspace */}
      {activeCard && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: 3D Interactive Card + Freeze + Limit */}
          <section className="xl:col-span-5 surface-card rounded-3xl p-6 flex flex-col items-center gap-6">
            <div className="w-full flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">
                  {activeCard.label}
                </h2>
                <p className="text-xs text-ink-muted">
                  Hover to tilt · Click card to flip & copy CVV
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-elevated text-ink-secondary">
                {activeCard.currency}
              </span>
            </div>

            <InteractiveCard card={activeCard} privacyMode={privacyMode} />

            <div className="w-full space-y-4">
              {/* Freeze button */}
              <button
                onClick={() => toggleCardFreeze(activeCard.id)}
                className={`w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all border ${
                  activeCard.frozen
                    ? "bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-400/40"
                    : "bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 text-ink border-slate-900/10 dark:border-white/10"
                }`}
              >
                {activeCard.frozen ? (
                  <>
                    <Unlock className="w-4 h-4" /> Unfreeze Card ••{activeCard.last4}
                  </>
                ) : (
                  <>
                    <Snowflake className="w-4 h-4" /> Freeze Card Immediately
                  </>
                )}
              </button>

              {/* Dynamic Spend Limit Slider */}
              <div className="rounded-2xl bg-elevated/70 p-4 border border-slate-900/5 dark:border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">
                    Monthly Spend Cap
                  </span>
                  <span className="font-mono font-bold text-emerald-500">
                    {formatCurrency(activeCard.monthlyLimit, activeCard.currency)}
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={50000}
                  step={500}
                  value={activeCard.monthlyLimit}
                  onChange={(e) =>
                    updateCardLimit(activeCard.id, Number(e.target.value))
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] font-mono text-ink-muted">
                  <span>
                    Spent:{" "}
                    {formatCurrency(activeCard.monthlySpent, activeCard.currency, {
                      masked: privacyMode,
                    })}
                  </span>
                  <span>
                    Remaining:{" "}
                    {formatCurrency(
                      Math.max(0, activeCard.monthlyLimit - activeCard.monthlySpent),
                      activeCard.currency,
                      { masked: privacyMode }
                    )}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Right: Security Controls + Card Ledger */}
          <section className="xl:col-span-7 flex flex-col gap-5">
            <div className="surface-card rounded-3xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Shield className="w-4.5 h-4.5 text-emerald-500" />
                <h2 className="text-base font-bold text-ink">
                  Real-Time Card Controls
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {settingRows.map((row) => {
                  const Icon = row.icon;
                  const enabled = activeCard.settings[row.key];
                  return (
                    <div
                      key={row.key}
                      className="rounded-2xl bg-elevated/70 border border-slate-900/5 dark:border-white/[0.07] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-surface flex items-center justify-center text-emerald-500 shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink">
                            {row.label}
                          </p>
                          <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">
                            {row.desc}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => toggleCardSetting(activeCard.id, row.key)}
                        className={`w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors ${
                          enabled ? "bg-emerald-500" : "bg-slate-600/40"
                        }`}
                        aria-label={`Toggle ${row.label}`}
                      >
                        <motion.div
                          layout
                          transition={{ type: "spring", stiffness: 500, damping: 32 }}
                          className={`w-5 h-5 rounded-full bg-white shadow-sm ${
                            enabled ? "ml-auto" : "mr-auto"
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card-Specific Transactions */}
            <div className="surface-card rounded-3xl p-6 flex-1">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-ink">
                  Activity on ••{activeCard.last4}
                </h2>
                <span className="text-xs font-mono text-ink-muted">
                  {cardTransactions.length} transactions
                </span>
              </div>

              {cardTransactions.length === 0 ? (
                <div className="py-10 text-center text-xs text-ink-muted">
                  No settled charges on this card yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-900/5 dark:divide-white/[0.06]">
                  {cardTransactions.map((tx) => (
                    <button
                      key={tx.id}
                      onClick={() => setSelectedTransaction(tx)}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-elevated/60 px-2 -mx-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">
                          {tx.merchant}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {tx.category} · {tx.location}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-ink shrink-0">
                        {formatCurrency(tx.amount, tx.currency, {
                          masked: privacyMode,
                        })}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </motion.div>
  );
}
