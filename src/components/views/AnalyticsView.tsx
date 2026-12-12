"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Pencil,
  Check,
} from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { formatCurrency, MONTHLY_CASHFLOW } from "@/data/mockData";
import { SpendingDonut } from "@/components/charts/SpendingDonut";

export function AnalyticsView() {
  const {
    budgets,
    vaults,
    totalVaultsUsd,
    privacyMode,
    updateBudgetLimit,
    setActiveModal,
  } = useFinance();

  const [editingBudget, setEditingBudget] = useState<string | null>(null);
  const [draftLimit, setDraftLimit] = useState("");
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const maxCashflow = Math.max(
    ...MONTHLY_CASHFLOW.flatMap((m) => [m.income, m.expense])
  );

  const startEdit = (id: string, currentLimit: number) => {
    setEditingBudget(id);
    setDraftLimit(String(currentLimit));
  };

  const commitEdit = (id: string) => {
    const val = parseFloat(draftLimit);
    if (!isNaN(val) && val >= 100) {
      updateBudgetLimit(id, val);
    }
    setEditingBudget(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-500">
            Cashflow Intelligence & Reserves
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Budgets & High-Yield Vaults
          </h1>
        </div>
        <button
          onClick={() => setActiveModal({ type: "newVault" })}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-500/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Savings Vault
        </button>
      </div>

      {/* Top Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 6-Month Cashflow Bar Chart */}
        <section className="xl:col-span-7 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-base font-bold text-ink">
                6-Month Income vs. Expenses
              </h2>
              <p className="text-xs text-ink-muted">
                Hover bars to inspect net savings rate
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink-secondary">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                Income
              </span>
              <span className="flex items-center gap-1.5 text-ink-secondary">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600" />
                Expenses
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-56 pt-6">
            {MONTHLY_CASHFLOW.map((m) => {
              const incH = (m.income / maxCashflow) * 100;
              const expH = (m.expense / maxCashflow) * 100;
              const isHover = hoveredMonth === m.month;
              const savingsRate = ((m.income - m.expense) / m.income) * 100;

              return (
                <div
                  key={m.month}
                  onMouseEnter={() => setHoveredMonth(m.month)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className="relative flex flex-col items-center h-full justify-end group cursor-pointer"
                >
                  {isHover && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="absolute -top-7 z-10 glass-panel rounded-xl px-2.5 py-1.5 text-[10px] font-mono whitespace-nowrap shadow-lg"
                    >
                      <span className="text-emerald-500 font-bold">
                        +{savingsRate.toFixed(0)}% saved
                      </span>
                    </motion.div>
                  )}

                  <div className="w-full flex items-end justify-center gap-1.5 h-44">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${incH}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className="w-4 sm:w-6 rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400 group-hover:brightness-110 transition-all"
                    />
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${expH}%` }}
                      transition={{ duration: 0.6, delay: 0.08, ease: "easeOut" }}
                      className="w-4 sm:w-6 rounded-t-lg bg-slate-300 dark:bg-slate-700 group-hover:bg-slate-400 dark:group-hover:bg-slate-600 transition-all"
                    />
                  </div>
                  <span className="mt-2.5 text-xs font-mono text-ink-muted group-hover:text-ink font-medium">
                    {m.month}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Category Donut */}
        <section className="xl:col-span-5 surface-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-bold text-ink">Category Mix</h2>
            <p className="text-xs text-ink-muted">
              Current billing cycle allocation
            </p>
          </div>
          <SpendingDonut budgets={budgets} privacyMode={privacyMode} />
        </section>
      </div>

      {/* Editable Monthly Budgets */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">
              Monthly Spending Caps
            </h2>
            <p className="text-xs text-ink-muted">
              Click the edit icon on any category to update its monthly threshold
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((b) => {
            const pct = (b.spent / b.limit) * 100;
            const over = pct > 100;
            const warn = pct >= 85 && pct <= 100;

            return (
              <div
                key={b.id}
                className="rounded-2xl bg-elevated/70 border border-slate-900/5 dark:border-white/[0.07] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: b.color }}
                    />
                    <span className="text-sm font-bold text-ink">
                      {b.category}
                    </span>
                  </div>

                  {editingBudget === b.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        value={draftLimit}
                        onChange={(e) => setDraftLimit(e.target.value)}
                        className="w-20 px-2 py-0.5 rounded-lg bg-surface border border-emerald-500 font-mono text-xs text-ink"
                      />
                      <button
                        onClick={() => commitEdit(b.id)}
                        className="p-1 rounded-lg bg-emerald-500 text-slate-950"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => startEdit(b.id, b.limit)}
                      className="p-1.5 rounded-lg hover:bg-surface text-ink-muted hover:text-ink transition-colors"
                      title="Edit monthly budget cap"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-baseline justify-between font-mono text-xs">
                  <span className="text-base font-bold text-ink">
                    {formatCurrency(b.spent, "USD", { masked: privacyMode })}
                  </span>
                  <span className="text-ink-muted">
                    / {formatCurrency(b.limit, "USD")}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-surface overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, pct)}%` }}
                    transition={{ duration: 0.5 }}
                    className={`h-full rounded-full ${
                      over
                        ? "bg-rose-500"
                        : warn
                          ? "bg-amber-400"
                          : "bg-emerald-500"
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={`font-mono font-semibold ${
                      over
                        ? "text-rose-500"
                        : warn
                          ? "text-amber-400"
                          : "text-emerald-500"
                    }`}
                  >
                    {pct.toFixed(0)}% used
                  </span>
                  {over && (
                    <span className="inline-flex items-center gap-1 text-rose-400 font-medium">
                      <AlertTriangle className="w-3 h-3" /> Over limit
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* High-Yield Savings Vaults */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-ink">
              High-Yield Treasury Vaults
            </h2>
            <p className="text-xs text-ink-muted">
              Total reserved:{" "}
              <span className="font-mono font-semibold text-emerald-500">
                {formatCurrency(totalVaultsUsd, "USD", { masked: privacyMode })}
              </span>{" "}
              earning up to 4.90% APY
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vaults.map((v) => {
            const pct = Math.min(100, (v.current / v.target) * 100);
            return (
              <motion.div
                key={v.id}
                whileHover={{ y: -2 }}
                className="surface-card rounded-3xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: v.accent }}
                      />
                      <h3 className="text-base font-bold text-ink">{v.name}</h3>
                    </div>
                    <p className="text-xs text-ink-muted mt-1">
                      Auto-save {formatCurrency(v.autoSaveMonthly)}/mo ·{" "}
                      <span className="text-emerald-500 font-mono font-semibold">
                        {v.apy.toFixed(2)}% APY
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-elevated text-ink">
                    {pct.toFixed(0)}%
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between font-mono">
                    <span className="text-2xl font-extrabold text-ink">
                      {formatCurrency(v.current, "USD", { masked: privacyMode })}
                    </span>
                    <span className="text-xs text-ink-muted">
                      Goal {formatCurrency(v.target, "USD")}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-elevated overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6 }}
                      style={{ backgroundColor: v.accent }}
                      className="h-full rounded-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() =>
                      setActiveModal({
                        type: "vaultTransfer",
                        vaultId: v.id,
                        direction: "deposit",
                      })
                    }
                    className="py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" /> Deposit
                  </button>
                  <button
                    onClick={() =>
                      setActiveModal({
                        type: "vaultTransfer",
                        vaultId: v.id,
                        direction: "withdraw",
                      })
                    }
                    className="py-2.5 rounded-xl bg-elevated hover:bg-slate-900/10 dark:hover:bg-white/10 text-ink font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ArrowUpFromLine className="w-3.5 h-3.5" /> Withdraw
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>
    </motion.div>
  );
}
